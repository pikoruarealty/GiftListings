/** What the CRM sync reads and notes. Every field is personal data: nothing here logs. */
import {
  and,
  asc,
  eq,
  inArray,
  isNotNull,
  isNull,
  lt,
  ne,
  notInArray,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import type { LeadToSend } from '@/lib/crm/payload';
import { FINAL_STATUSES, isStatus } from '@/lib/crm/status';
import type { EnquiryStatus, SiteVisitStatus } from '../types';
import { getDb } from './client';
import * as t from './schema';

export type LeadType = LeadToSend['type'];

export interface CrmState {
  status: EnquiryStatus | SiteVisitStatus;
  advisor: { name: string; phone: string | null } | null;
  /** A visit's date as the CRM now has it. */
  scheduledAt: Date | null;
}

export interface SyncedLead {
  type: LeadType;
  id: string;
  crmId: string;
}

const tableOf = (type: LeadType) => (type === 'site_visit' ? t.siteVisits : t.enquiries);

export function createDbCrmStore(url?: string) {
  const db = () => getDb(url).db;

  return {
    /** Waiting to go, oldest first. Nobody who has since asked not to be contacted. */
    async pendingLeads(limit: number): Promise<LeadToSend[]> {
      const waiting = <T extends typeof t.enquiries | typeof t.siteVisits>(table: T, also?: SQL) =>
        db()
          .select()
          .from(table as typeof t.enquiries)
          .innerJoin(t.customers, eq(table.customerId, t.customers.id))
          .where(
            and(
              eq(table.crmSyncStatus, 'pending'),
              isNull(t.customers.doNotContactAt),
              isNull(t.customers.erasedAt),
              also,
            ),
          )
          .orderBy(asc(table.createdAt))
          .limit(limit);
      const [asked, visits] = await Promise.all([
        // One taken back before it was sent is not sent.
        waiting(t.enquiries, isNull(t.enquiries.cancelledAt)),
        waiting(t.siteVisits),
      ]);
      const people = [...new Set([...asked, ...visits].map((r) => r.customer.id))];
      const consents = people.length
        ? await db()
            .select()
            .from(t.consentLog)
            .where(and(inArray(t.consentLog.customerId, people), eq(t.consentLog.granted, true)))
            .orderBy(asc(t.consentLog.acceptedAt))
        : [];
      /** The tick this submission was taken with: the latest of its kind up to then. */
      const consentFor = (customerId: string, purpose: LeadType, at: Date) => {
        const own = consents.filter((c) => c.customerId === customerId && c.purpose === purpose);
        const found = own.filter((c) => c.createdAt <= new Date(at.getTime() + 60_000)).at(-1);
        const c = found ?? own[0];
        return c
          ? { textVersion: c.consentTextVersion, acceptedAt: c.acceptedAt, pageUrl: c.pageUrl }
          : null;
      };

      const lead = (
        type: LeadType,
        r: (typeof asked)[number]['enquiry'],
        person: (typeof asked)[number]['customer'],
        extra: Pick<LeadToSend, 'kind' | 'message' | 'scheduledAt'>,
      ): LeadToSend => ({
        type,
        id: r.id,
        number: r.number!,
        createdAt: r.createdAt,
        name: person.name,
        phone: person.phoneE164,
        email: person.email,
        phoneVerified: !!person.phoneVerifiedAt,
        projectId: r.projectId,
        projectSlug: r.projectSlug,
        projectName: r.projectName,
        unitId: r.configurationId,
        unitLabel: r.configurationLabel,
        attribution: {
          utmSource: r.utmSource ?? undefined,
          utmMedium: r.utmMedium ?? undefined,
          utmCampaign: r.utmCampaign ?? undefined,
          utmContent: r.utmContent ?? undefined,
          landingUrl: r.landingUrl ?? undefined,
          referrer: r.referrer ?? undefined,
        },
        consent: consentFor(person.id, type, r.createdAt),
        ...extra,
      });

      return [
        ...asked.map(({ enquiry: r, customer }) =>
          lead('enquiry', r, customer, { kind: r.kind, message: r.message, scheduledAt: null }),
        ),
        ...(
          visits as unknown as {
            site_visit: typeof t.siteVisits.$inferSelect;
            customer: (typeof asked)[number]['customer'];
          }[]
        ).map(({ site_visit: r, customer }) =>
          lead('site_visit', r as unknown as (typeof asked)[number]['enquiry'], customer, {
            kind: null,
            message: r.notes,
            scheduledAt: r.scheduledAt,
          }),
        ),
      ]
        .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
        .slice(0, limit);
    },

    /** Visits the CRM has, whose visitor has since moved or cancelled them. */
    async visitChanges(limit: number) {
      const rows = await db()
        .select({
          id: t.siteVisits.id,
          crmId: t.siteVisits.crmLeadId,
          change: t.siteVisits.crmChange,
        })
        .from(t.siteVisits)
        .innerJoin(t.customers, eq(t.siteVisits.customerId, t.customers.id))
        .where(
          and(
            isNotNull(t.siteVisits.crmChange),
            isNotNull(t.siteVisits.crmLeadId),
            isNull(t.customers.erasedAt),
          ),
        )
        .limit(limit);
      return rows.map((r) => ({ id: r.id, crmId: r.crmId!, change: r.change! }));
    },

    /** The CRM took it, or never will. A later change by the visitor is left waiting. */
    async visitChangeDone(
      id: string,
      changedAt: string,
      outcome: { status: string; scheduledAt: Date | null } | { refused: string },
      now: Date,
    ) {
      await db()
        .update(t.siteVisits)
        .set({
          crmChange: null,
          ...('refused' in outcome
            ? { crmError: outcome.refused.slice(0, 200) }
            : {
                crmError: null,
                status: outcome.status as never,
                crmStatusAt: now,
                ...(outcome.scheduledAt ? { scheduledAt: outcome.scheduledAt } : {}),
              }),
        })
        .where(and(eq(t.siteVisits.id, id), sql`${t.siteVisits.crmChange}->>'at' = ${changedAt}`));
    },

    async markSent(type: LeadType, id: string, crmId: string, status: string, at: Date) {
      const table = tableOf(type);
      await db()
        .update(table)
        .set({
          crmLeadId: crmId,
          crmSyncStatus: 'synced',
          crmSyncedAt: at,
          crmError: null,
          crmStatusAt: at,
          // A visit the visitor has already changed keeps their change until it is sent.
          status:
            type === 'site_visit'
              ? sql`case when ${t.siteVisits.crmChange} is null then ${status}::site_visit_status else ${t.siteVisits.status} end`
              : (status as never),
        })
        .where(eq(table.id, id));
    },

    async markRefused(type: LeadType, id: string, why: string) {
      const table = tableOf(type);
      await db()
        .update(table)
        .set({ crmSyncStatus: 'failed', crmError: why.slice(0, 200) })
        .where(eq(table.id, id));
    },

    /** In the CRM, not finished, and not looked at since `before`. */
    async toCheck(before: Date, limit: number): Promise<SyncedLead[]> {
      const due = async (type: LeadType) => {
        const table = tableOf(type);
        // Each table's column only knows its own words.
        const finished = FINAL_STATUSES.filter((status) => isStatus(type, status));
        const rows = await db()
          .select({ id: table.id, crmId: table.crmLeadId })
          .from(table)
          .where(
            and(
              eq(table.crmSyncStatus, 'synced'),
              isNotNull(table.crmLeadId),
              lt(table.crmSyncedAt, before),
              notInArray(table.status as never, finished as never),
            ),
          )
          .orderBy(asc(table.crmSyncedAt))
          .limit(limit);
        return rows.map((r) => ({ type, id: r.id, crmId: r.crmId! }));
      };
      return (await Promise.all([due('enquiry'), due('site_visit')])).flat().slice(0, limit);
    },

    async checked(type: LeadType, id: string, at: Date) {
      const table = tableOf(type);
      await db().update(table).set({ crmSyncedAt: at }).where(eq(table.id, id));
    },

    /** Takes the CRM's word, unless something newer from it is already there. */
    async applyState(type: LeadType, id: string, state: CrmState, at: Date) {
      const table = tableOf(type);
      await db()
        .update(table)
        .set({
          status: state.status as never,
          crmAdvisor: state.advisor,
          crmStatusAt: at,
          updatedAt: new Date(),
          ...(type === 'site_visit' && state.scheduledAt ? { scheduledAt: state.scheduledAt } : {}),
        })
        .where(
          and(
            eq(table.id, id),
            or(isNull(table.crmStatusAt), sql`${table.crmStatusAt} <= ${at.toISOString()}`),
            // The CRM has not heard of the visitor's change yet: its news is older than that.
            type === 'site_visit' ? isNull(t.siteVisits.crmChange) : undefined,
          ),
        );
    },

    /** Which table a submission id belongs to, and whose it is. */
    async findLead(id: string): Promise<{ type: LeadType; customerId: string } | null> {
      for (const type of ['enquiry', 'site_visit'] as const) {
        const table = tableOf(type);
        const [row] = await db()
          .select({ customerId: table.customerId })
          .from(table)
          .where(eq(table.id, id));
        if (row) return { type, customerId: row.customerId };
      }
      return null;
    },

    async optOutsToSend(limit: number) {
      return db()
        .select({
          id: t.customers.id,
          phone: t.customers.phoneE164,
          at: t.customers.doNotContactAt,
        })
        .from(t.customers)
        .where(
          and(
            isNotNull(t.customers.doNotContactAt),
            isNull(t.customers.erasedAt),
            or(
              isNull(t.customers.crmOptOutAt),
              lt(t.customers.crmOptOutAt, t.customers.doNotContactAt),
            ),
          ),
        )
        .limit(limit) as Promise<{ id: string; phone: string; at: Date }[]>;
    },

    async optOutSent(customerId: string, at: Date) {
      await db().update(t.customers).set({ crmOptOutAt: at }).where(eq(t.customers.id, customerId));
    },

    /** A CRM user marked the person "do not contact": it is not sent back. */
    async optedOutInCrm(customerId: string, at: Date) {
      await db()
        .update(t.customers)
        .set({ doNotContactAt: at, crmOptOutAt: at })
        .where(and(eq(t.customers.id, customerId), isNull(t.customers.doNotContactAt)));
    },

    /** Deletion requests made here with a proved number, not yet passed on. */
    async erasuresToSend(limit: number) {
      return db()
        .select({
          id: t.privacyRequests.id,
          phone: t.customers.phoneE164,
          at: t.privacyRequests.createdAt,
        })
        .from(t.privacyRequests)
        .innerJoin(t.customers, eq(t.privacyRequests.customerId, t.customers.id))
        .where(
          and(
            eq(t.privacyRequests.kind, 'erasure'),
            eq(t.privacyRequests.phoneVerified, true),
            ne(t.privacyRequests.status, 'refused'),
            isNull(t.privacyRequests.crmSentAt),
            isNull(t.customers.erasedAt),
          ),
        )
        .limit(limit);
    },

    async erasureSent(id: string, requestId: string, at: Date) {
      await db()
        .update(t.privacyRequests)
        .set({ crmRequestId: requestId, crmSentAt: at })
        .where(eq(t.privacyRequests.id, id));
    },

    async erasureDecided(requestId: string, outcome: 'erased' | 'rejected') {
      await db()
        .update(t.privacyRequests)
        .set({ crmOutcome: outcome })
        .where(eq(t.privacyRequests.crmRequestId, requestId));
    },

    /** False when this report was applied before. */
    async firstTime(eventId: string): Promise<boolean> {
      const added = await db()
        .insert(t.crmEvents)
        .values({ id: eventId })
        .onConflictDoNothing()
        .returning({ id: t.crmEvents.id });
      return added.length > 0;
    },

    /** A report that could not be applied is taken again when the CRM repeats it. */
    async forget(eventId: string): Promise<void> {
      await db().delete(t.crmEvents).where(eq(t.crmEvents.id, eventId));
    },
  };
}

export type CrmStore = ReturnType<typeof createDbCrmStore>;
