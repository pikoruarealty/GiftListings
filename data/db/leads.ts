/**
 * Writes leads: the person, the consent they gave, and the enquiry or visit. Callers check the
 * input first (data/lead-actions). Nothing here logs: every field is personal data.
 */
import { and, asc, eq, inArray, isNull, ne, notInArray, sql } from 'drizzle-orm';
import type {
  ConsentRecord,
  EnquiryInput,
  EnquiryRecord,
  SavedEnquiry,
  SiteVisitInput,
  VisitChange,
} from '../types';
import { FINAL_STATUSES, LEAD_STATUSES } from '@/lib/crm/status';
import type { Action, Device, VisitorRef } from '@/lib/analytics/events';
import { isRequest, REQUEST_KINDS } from '@/lib/enquiry';
import { saveEvent } from './analytics';
import { getDb } from './client';
import * as t from './schema';

/** The statuses of an enquiry nothing more is expected of. */
const CLOSED = LEAD_STATUSES.filter((s) => FINAL_STATUSES.includes(s));

const IST_MS = (5 * 60 + 30) * 60_000;

/** What the server knows that the visitor's input does not. */
export interface LeadContext {
  userAgent: string | null;
  /** A real code reached this number. Never true in test mode. */
  verified: boolean;
  /** The sending browser's ids, only where it accepted the browsing record. */
  browser?: VisitorRef | null;
  device?: Device;
}

type Db = ReturnType<typeof getDb>['db'];
type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
type LeadInput = EnquiryInput | SiteVisitInput;

/** One row per phone number. A name already held is not blanked by a download without one. */
async function saveCustomer(tx: Tx, input: LeadInput, verified: boolean): Promise<string> {
  const [row] = await tx
    .insert(t.customers)
    .values({
      phoneE164: input.token.phoneE164,
      name: input.name,
      email: input.email,
      phoneVerifiedAt: verified ? new Date() : null,
    })
    .onConflictDoUpdate({
      target: t.customers.phoneE164,
      set: {
        name: sql`coalesce(excluded.name, ${t.customers.name})`,
        email: sql`coalesce(excluded.email, ${t.customers.email})`,
        lastSeenAt: new Date(),
        // Someone who proves their number and asks again has asked to be contacted.
        ...(verified ? { phoneVerifiedAt: new Date(), doNotContactAt: null } : {}),
      },
    })
    .returning({ id: t.customers.id });
  return row!.id;
}

/**
 * Records what was agreed with this lead. Someone who was not asked again keeps the time they
 * first agreed to this wording, as the server recorded it.
 */
async function saveConsent(
  tx: Tx,
  customerId: string,
  consent: ConsentRecord,
  context: LeadContext,
) {
  const [first] = await tx
    .select({ at: t.consentLog.acceptedAt })
    .from(t.consentLog)
    .where(
      and(
        eq(t.consentLog.customerId, customerId),
        eq(t.consentLog.consentTextVersion, consent.consentTextVersion),
        inArray(t.consentLog.purpose, ['enquiry', 'site_visit']),
      ),
    )
    .orderBy(asc(t.consentLog.acceptedAt))
    .limit(1);
  const row = {
    customerId,
    consentTextVersion: consent.consentTextVersion,
    language: consent.language,
    pageUrl: consent.pageUrl,
    userAgent: context.userAgent,
  };
  const now = new Date();
  await tx
    .insert(t.consentLog)
    .values({ ...row, purpose: consent.purpose, acceptedAt: first?.at ?? now });
  if (consent.marketing) {
    await tx.insert(t.consentLog).values({
      ...row,
      purpose: 'marketing',
      granted: consent.marketing === 'granted',
      acceptedAt: now,
    });
  }
}

/**
 * The browser to keep with a lead. One that already sent another number's request is left off:
 * on a shared device, one person's browsing must not be read as another's.
 */
async function ownBrowser(tx: Tx, customerId: string, context: LeadContext) {
  const id = context.browser?.visitor;
  if (!id) return null;
  for (const table of [t.enquiries, t.siteVisits]) {
    const [other] = await tx
      .select({ id: table.id })
      .from(table)
      .where(and(eq(table.visitorId, id), ne(table.customerId, customerId)))
      .limit(1);
    if (other) return null;
  }
  return id;
}

/** Marks the visit as one that sent a request. Never allowed to fail the request itself. */
async function noteSent(projectSlug: string, action: Action, context: LeadContext, url?: string) {
  if (!context.browser) return;
  try {
    await saveEvent(
      {
        ...context.browser,
        name: 'sent',
        screen: 'project',
        item: projectSlug,
        action,
        seconds: null,
        source: null,
        device: context.device ?? 'computer',
      },
      url,
    );
  } catch {
    console.error('analytics event not saved');
  }
}

const leadValues = (input: LeadInput, customerId: string) => ({
  customerId,
  projectId: input.projectId,
  projectSlug: input.projectSlug,
  projectName: input.projectName,
  configurationId: input.configurationIds[0] ?? null,
  configurationLabel: input.configurationLabels[0] ?? null,
  ...input.attribution,
});

export function createDbLeadStore(url?: string) {
  return {
    async saveEnquiry(input: EnquiryInput, context: LeadContext): Promise<SavedEnquiry> {
      const saved: SavedEnquiry = await getDb(url).db.transaction(async (tx) => {
        const customerId = await saveCustomer(tx, input, context.verified);
        await saveConsent(tx, customerId, input.consent, context);
        if (isRequest(input.kind)) {
          // Saving the person above locks their row, so two taps cannot both find nothing here.
          const [open] = await tx
            .select({ id: t.enquiries.id, number: t.enquiries.number })
            .from(t.enquiries)
            .where(
              and(
                eq(t.enquiries.customerId, customerId),
                eq(t.enquiries.projectId, input.projectId),
                eq(t.enquiries.kind, input.kind),
                isNull(t.enquiries.cancelledAt),
                notInArray(t.enquiries.status, CLOSED),
              ),
            )
            .limit(1);
          if (open) return { id: open.id, reference: `GL-${open.number}`, already: true };
        }
        const [row] = await tx
          .insert(t.enquiries)
          .values({
            ...leadValues(input, customerId),
            visitorId: await ownBrowser(tx, customerId, context),
            kind: input.kind,
            message: input.message,
          })
          .returning({ id: t.enquiries.id, number: t.enquiries.number });
        return { id: row!.id, reference: `GL-${row!.number}` };
      });
      const asked = isRequest(input.kind) ? input.kind : 'document';
      if (!saved.already) await noteSent(input.projectSlug, asked, context, url);
      return saved;
    },

    async saveSiteVisit(input: SiteVisitInput, context: LeadContext) {
      const saved = await getDb(url).db.transaction(async (tx) => {
        const customerId = await saveCustomer(tx, input, context.verified);
        await saveConsent(tx, customerId, input.consent, context);
        const [row] = await tx
          .insert(t.siteVisits)
          .values({
            ...leadValues(input, customerId),
            visitorId: await ownBrowser(tx, customerId, context),
            scheduledAt: new Date(input.scheduledAt),
            notes: input.notes,
          })
          .returning({ id: t.siteVisits.id, number: t.siteVisits.number });
        return { id: row!.id, reference: `SV-${row!.number}` };
      });
      await noteSent(input.projectSlug, 'site_visit', context, url);
      return saved;
    },

    /**
     * A visitor moving or cancelling their own visit: the number must be the one it was booked
     * with, and only a visit still to happen can change. A new time needs confirming again.
     */
    async changeVisit(id: string, phoneE164: string, change: VisitChange): Promise<boolean> {
      const { db } = getDb(url);
      const at = new Date();
      const rows = await db
        .update(t.siteVisits)
        .set({
          ...('cancel' in change
            ? { status: 'cancelled' as const, crmChange: { at: at.toISOString(), cancel: true } }
            : {
                status: 'requested' as const,
                scheduledAt: new Date(change.scheduledAt),
                crmChange: { at: at.toISOString(), scheduledAt: change.scheduledAt },
              }),
          updatedAt: at,
        })
        .where(
          and(
            eq(t.siteVisits.id, id),
            inArray(t.siteVisits.status, ['requested', 'confirmed']),
            inArray(
              t.siteVisits.customerId,
              db
                .select({ id: t.customers.id })
                .from(t.customers)
                .where(eq(t.customers.phoneE164, phoneE164)),
            ),
          ),
        )
        .returning({ id: t.siteVisits.id });
      return rows.length > 0;
    },

    /** A visitor taking back their own quotation or virtual tour request. */
    async cancelEnquiry(id: string, phoneE164: string): Promise<boolean> {
      const { db } = getDb(url);
      const at = new Date();
      const rows = await db
        .update(t.enquiries)
        .set({ cancelledAt: at, updatedAt: at })
        .where(
          and(
            eq(t.enquiries.id, id),
            inArray(t.enquiries.kind, REQUEST_KINDS),
            isNull(t.enquiries.cancelledAt),
            inArray(
              t.enquiries.customerId,
              db
                .select({ id: t.customers.id })
                .from(t.customers)
                .where(eq(t.customers.phoneE164, phoneE164)),
            ),
          ),
        )
        .returning({ id: t.enquiries.id });
      return rows.length > 0;
    },

    /** "My enquiries". Only ever call this for a number a real code has proved. */
    async listByPhone(phoneE164: string): Promise<EnquiryRecord[]> {
      const { db } = getDb(url);
      const mine = eq(t.customers.phoneE164, phoneE164);
      const [asked, visits] = await Promise.all([
        db
          .select()
          .from(t.enquiries)
          .innerJoin(t.customers, eq(t.enquiries.customerId, t.customers.id))
          .where(mine),
        db
          .select()
          .from(t.siteVisits)
          .innerJoin(t.customers, eq(t.siteVisits.customerId, t.customers.id))
          .where(mine),
      ]);
      const shared = (
        r: (typeof asked)[number]['enquiry'] | (typeof visits)[number]['site_visit'],
      ) => ({
        id: r.id,
        projectId: r.projectId,
        projectSlug: r.projectSlug,
        projectName: r.projectName,
        configurationLabels: r.configurationLabel ? [r.configurationLabel] : [],
        createdAt: r.createdAt.toISOString(),
      });
      return [
        ...asked.map(({ enquiry: r }): EnquiryRecord => ({
          ...shared(r),
          reference: `GL-${r.number}`,
          type: 'enquiry',
          kind: r.kind,
          status: r.cancelledAt ? 'cancelled' : r.status,
          scheduledAt: null,
        })),
        ...visits.map(({ site_visit: r }): EnquiryRecord => ({
          ...shared(r),
          reference: `SV-${r.number}`,
          type: 'site_visit',
          kind: null,
          status: r.status,
          // Shown as India time, which visit slots are written in.
          scheduledAt: `${new Date(r.scheduledAt.getTime() + IST_MS).toISOString().slice(0, 19)}+05:30`,
        })),
      ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
  };
}
