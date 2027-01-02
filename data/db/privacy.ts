/**
 * What a person can ask about their data, what staff do about it, and when it is removed.
 * Every field here is personal data: nothing logs it. Callers check who is asking.
 */
import { and, asc, desc, eq, inArray, isNotNull, isNull, lt, ne, or, sql } from 'drizzle-orm';
import { createHash, randomUUID } from 'node:crypto';
import { CONSENT_VERSION } from '@/lib/config/consent';
import { PRIVACY } from '@/lib/config/privacy';
import type { PrivacyKind, PrivacyRequest, PrivacyStatus } from '../types';
import { getDb } from './client';
import * as t from './schema';

const DAY_MS = 24 * 60 * 60_000;

/** `date` moved by whole months. */
export function monthsAfter(date: Date, months: number): Date {
  const out = new Date(date);
  out.setUTCMonth(out.getUTCMonth() + months);
  return out;
}

const toRequest = (r: typeof t.privacyRequests.$inferSelect): PrivacyRequest => ({
  id: r.id,
  reference: `PR-${r.number}`,
  kind: r.kind,
  details: r.details,
  status: r.status,
  response: r.response,
  phoneVerified: r.phoneVerified,
  createdAt: r.createdAt.toISOString(),
  dueAt: r.dueAt.toISOString(),
  resolvedAt: r.resolvedAt?.toISOString() ?? null,
});

/** The person holding this number, made if new. Asking about data is not contact: it does not
 * move the day their data is due to be removed. */
async function personByPhone(phoneE164: string, url?: string) {
  const { db } = getDb(url);
  await db.insert(t.customers).values({ phoneE164 }).onConflictDoNothing();
  const [row] = await db.select().from(t.customers).where(eq(t.customers.phoneE164, phoneE164));
  return row!;
}

async function withdrawAll(customerId: string, pageUrl: string, url?: string) {
  const { db } = getDb(url);
  const now = new Date();
  const alerts = await db
    .update(t.alerts)
    .set({ stoppedAt: now, pending: null })
    .where(and(eq(t.alerts.customerId, customerId), isNull(t.alerts.stoppedAt)))
    .returning({ id: t.alerts.id });
  const followed = await db
    .update(t.follows)
    .set({ stoppedAt: now, pending: null })
    .where(and(eq(t.follows.customerId, customerId), isNull(t.follows.stoppedAt)))
    .returning({ id: t.follows.id });
  const purposes = [
    'enquiry',
    'site_visit',
    'marketing',
    ...(alerts.length || followed.length ? (['whatsapp_updates'] as const) : []),
  ] as const;
  await db.insert(t.consentLog).values(
    purposes.map((purpose) => ({
      customerId,
      purpose,
      granted: false,
      consentTextVersion: CONSENT_VERSION,
      acceptedAt: now,
      pageUrl,
    })),
  );
  await db
    .update(t.customers)
    .set({ doNotContactAt: now })
    .where(and(eq(t.customers.id, customerId), isNull(t.customers.doNotContactAt)));
}

/**
 * Files a request. With a proven number, withdrawing and deleting take effect at once: contact
 * stops now, and erasure follows when the law allows. Unproven requests wait for staff.
 */
export async function fileRequest(
  input: { phoneE164: string; kind: PrivacyKind; details: string | null; verified: boolean },
  url?: string,
): Promise<PrivacyRequest> {
  const { db } = getDb(url);
  const person = await personByPhone(input.phoneE164, url);
  const stops = input.kind === 'withdraw' || input.kind === 'erasure';
  if (input.verified && stops) await withdrawAll(person.id, '/your-data', url);
  // Withdrawing is complete once done; everything else is answered by a person.
  const done = input.verified && input.kind === 'withdraw';
  const now = new Date();
  const [row] = await db
    .insert(t.privacyRequests)
    .values({
      customerId: person.id,
      kind: input.kind,
      details: input.details,
      phoneVerified: input.verified,
      status: done ? 'done' : 'open',
      resolvedAt: done ? now : null,
      dueAt: new Date(now.getTime() + PRIVACY.responseDays * DAY_MS),
    })
    .returning();
  return toRequest(row!);
}

/** Everything held about one person, for them or for the file sent to them. */
export async function personData(customerId: string, url?: string) {
  const { db } = getDb(url);
  const [[person], consents, enquiries, visits, requests, alerts, followed] = await Promise.all([
    db.select().from(t.customers).where(eq(t.customers.id, customerId)),
    db
      .select()
      .from(t.consentLog)
      .where(eq(t.consentLog.customerId, customerId))
      .orderBy(asc(t.consentLog.acceptedAt)),
    db
      .select()
      .from(t.enquiries)
      .where(eq(t.enquiries.customerId, customerId))
      .orderBy(asc(t.enquiries.createdAt)),
    db
      .select()
      .from(t.siteVisits)
      .where(eq(t.siteVisits.customerId, customerId))
      .orderBy(asc(t.siteVisits.createdAt)),
    db
      .select()
      .from(t.privacyRequests)
      .where(eq(t.privacyRequests.customerId, customerId))
      .orderBy(desc(t.privacyRequests.createdAt)),
    db.select().from(t.alerts).where(eq(t.alerts.customerId, customerId)),
    db
      .select({ follow: t.follows, project: t.projects.name })
      .from(t.follows)
      .innerJoin(t.projects, eq(t.follows.projectId, t.projects.id))
      .where(eq(t.follows.customerId, customerId)),
  ]);
  if (!person) return null;
  const browsers = [...new Set([...enquiries, ...visits].flatMap((r) => r.visitorId ?? []))];
  const browsed = browsers.length
    ? await db
        .select()
        .from(t.browsingEvents)
        .where(inArray(t.browsingEvents.visitorId, browsers))
        .orderBy(asc(t.browsingEvents.at))
    : [];
  const lead = (r: (typeof enquiries)[number] | (typeof visits)[number]) => ({
    project: r.projectName,
    unit: r.configurationLabel,
    at: r.createdAt.toISOString(),
    campaign: [r.utmSource, r.utmMedium, r.utmCampaign, r.utmContent].filter(Boolean),
    firstPage: r.landingUrl,
    cameFrom: r.referrer,
  });
  return {
    name: person.name,
    phone: person.phoneE164,
    email: person.email,
    firstSeen: person.createdAt.toISOString(),
    lastContact: person.lastSeenAt.toISOString(),
    doNotContact: !!person.doNotContactAt,
    agreements: consents.map((c) => ({
      purpose: c.purpose,
      agreed: c.granted,
      wording: c.consentTextVersion,
      language: c.language,
      at: c.acceptedAt.toISOString(),
      page: c.pageUrl,
      browser: c.userAgent,
    })),
    enquiries: enquiries.map((r) => ({
      reference: `GL-${r.number}`,
      kind: r.kind,
      message: r.message,
      cancelledAt: r.cancelledAt?.toISOString() ?? null,
      ...lead(r),
    })),
    visits: visits.map((r) => ({
      reference: `SV-${r.number}`,
      visitAt: r.scheduledAt.toISOString(),
      notes: r.notes,
      ...lead(r),
    })),
    alerts: alerts.map((a) => ({
      search: a.query,
      language: a.language,
      setAt: a.consentedAt.toISOString(),
      lastSentAt: a.lastSentAt?.toISOString() ?? null,
      on: !a.stoppedAt,
    })),
    following: followed.map(({ follow: f, project }) => ({
      project,
      about: f.topics,
      language: f.language,
      setAt: f.consentedAt.toISOString(),
      lastSentAt: f.lastSentAt?.toISOString() ?? null,
      on: !f.stoppedAt,
    })),
    requests: requests.map(toRequest),
    browsing: browsed.map((b) => ({
      at: b.at.toISOString(),
      what: b.name,
      screen: b.screen,
      about: b.item,
      tapped: b.action,
      seconds: b.seconds,
    })),
  };
}

export type PersonData = NonNullable<Awaited<ReturnType<typeof personData>>>;

export async function personDataByPhone(phoneE164: string, url?: string) {
  const [row] = await getDb(url)
    .db.select({ id: t.customers.id })
    .from(t.customers)
    .where(eq(t.customers.phoneE164, phoneE164));
  return row ? personData(row.id, url) : null;
}

/** A person's own correction, applied at once and noted as a request already answered. */
export async function correctPerson(
  phoneE164: string,
  values: { name: string | null; email: string | null },
  url?: string,
) {
  const { db } = getDb(url);
  const person = await personByPhone(phoneE164, url);
  await db.update(t.customers).set(values).where(eq(t.customers.id, person.id));
  const now = new Date();
  await db.insert(t.privacyRequests).values({
    customerId: person.id,
    kind: 'correction',
    details: 'Corrected by the person on the site.',
    phoneVerified: true,
    status: 'done',
    dueAt: now,
    resolvedAt: now,
  });
}

// ---------------------------------------------------------------- what staff see and do

/** When the law first allows this person's data to be removed. */
export const erasableFrom = (lastContact: Date) => monthsAfter(lastContact, PRIVACY.minimumMonths);

/** Open requests first, the soonest due at the top; then the answered ones, newest first. */
export async function listRequests(url?: string) {
  const rows = await getDb(url)
    .db.select()
    .from(t.privacyRequests)
    .innerJoin(t.customers, eq(t.privacyRequests.customerId, t.customers.id))
    .orderBy(desc(t.privacyRequests.createdAt))
    .limit(500);
  const all = rows.map(({ privacy_request: r, customer: c }) => ({
    ...toRequest(r),
    customerId: c.id,
    name: c.name,
    phone: c.erasedAt ? null : c.phoneE164,
    doNotContact: !!c.doNotContactAt,
    erased: !!c.erasedAt,
    erasableFrom: erasableFrom(c.lastSeenAt).toISOString(),
  }));
  const open = all
    .filter((r) => r.status === 'open')
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  return [...open, ...all.filter((r) => r.status !== 'open')];
}

export type AdminRequest = Awaited<ReturnType<typeof listRequests>>[number];

/** Answers a request. False when there is no such open request. */
export async function resolveRequest(
  id: string,
  status: Exclude<PrivacyStatus, 'open'>,
  response: string,
  url?: string,
) {
  const changed = await getDb(url)
    .db.update(t.privacyRequests)
    .set({ status, response, resolvedAt: new Date() })
    .where(and(eq(t.privacyRequests.id, id), eq(t.privacyRequests.status, 'open')))
    .returning({ id: t.privacyRequests.id });
  return changed.length > 0;
}

/** Staff action for a person who opted out by phone or message. */
export async function stopContacting(customerId: string, url?: string) {
  await withdrawAll(customerId, 'admin', url);
}

/**
 * Removes who the person was: name, number, email, messages, leads and browser names. The consent
 * log stays as proof, and the number is kept only as a one-way mark.
 */
async function anonymise(customerId: string, url?: string) {
  await getDb(url).db.transaction(async (tx) => {
    const [person] = await tx.select().from(t.customers).where(eq(t.customers.id, customerId));
    if (!person || person.erasedAt) return;
    const mark = createHash('sha256')
      .update(`${process.env.SESSION_SECRET ?? randomUUID()}:${person.phoneE164}`)
      .digest('hex')
      .slice(0, 32);
    const now = new Date();
    for (const table of [t.enquiries, t.siteVisits]) {
      await tx.delete(t.browsingEvents).where(
        inArray(
          t.browsingEvents.visitorId,
          tx
            .select({ id: sql<string>`${table.visitorId}` })
            .from(table)
            .where(and(eq(table.customerId, customerId), isNotNull(table.visitorId))),
        ),
      );
    }
    await tx.delete(t.enquiries).where(eq(t.enquiries.customerId, customerId));
    await tx.delete(t.siteVisits).where(eq(t.siteVisits.customerId, customerId));
    await tx.delete(t.alerts).where(eq(t.alerts.customerId, customerId));
    await tx.delete(t.follows).where(eq(t.follows.customerId, customerId));
    await tx.delete(t.otpChallenges).where(eq(t.otpChallenges.phoneE164, person.phoneE164));
    await tx
      .update(t.consentLog)
      .set({ userAgent: null })
      .where(eq(t.consentLog.customerId, customerId));
    await tx
      .update(t.privacyRequests)
      .set({ details: null })
      .where(eq(t.privacyRequests.customerId, customerId));
    await tx
      .update(t.privacyRequests)
      .set({ status: 'done', resolvedAt: now, response: 'Data removed.' })
      .where(
        and(
          eq(t.privacyRequests.customerId, customerId),
          eq(t.privacyRequests.kind, 'erasure'),
          eq(t.privacyRequests.status, 'open'),
        ),
      );
    await tx
      .update(t.customers)
      .set({
        name: null,
        email: null,
        phoneE164: `erased:${mark}`,
        phoneVerifiedAt: null,
        doNotContactAt: person.doNotContactAt ?? now,
        erasedAt: now,
      })
      .where(eq(t.customers.id, customerId));
  });
}

/** 'early' when the year the law asks for is not up. */
export async function erasePerson(
  customerId: string,
  now = new Date(),
  url?: string,
): Promise<'erased' | 'early' | 'none'> {
  const [person] = await getDb(url)
    .db.select()
    .from(t.customers)
    .where(eq(t.customers.id, customerId));
  if (!person || person.erasedAt) return 'none';
  if (now < erasableFrom(person.lastSeenAt)) return 'early';
  await anonymise(customerId, url);
  return 'erased';
}

export async function logAccess(actor: string, action: string, subject: string, url?: string) {
  await getDb(url).db.insert(t.accessLog).values({ actor, action, subject });
}

/**
 * The scheduled clean-up: people whose time is up (two years since the last contact, or a year
 * for someone who asked to be deleted), old one-time codes, and access and browsing records past
 * 13 months.
 * Email alerts, which have no person's record: unconfirmed ones after a week, stopped ones after
 * the year the law asks for, and running ones two years after they were last asked for.
 */
export async function applyRetention(
  { now = new Date(), dryRun = false }: { now?: Date; dryRun?: boolean } = {},
  url?: string,
) {
  const { db } = getDb(url);
  const asked = db
    .select({ id: t.privacyRequests.customerId })
    .from(t.privacyRequests)
    .where(and(eq(t.privacyRequests.kind, 'erasure'), ne(t.privacyRequests.status, 'refused')));
  const due = await db
    .select({ id: t.customers.id })
    .from(t.customers)
    .where(
      and(
        isNull(t.customers.erasedAt),
        or(
          lt(t.customers.lastSeenAt, monthsAfter(now, -PRIVACY.retentionMonths)),
          and(
            lt(t.customers.lastSeenAt, monthsAfter(now, -PRIVACY.minimumMonths)),
            inArray(t.customers.id, asked),
          ),
        ),
      ),
    );
  if (!dryRun) {
    for (const { id } of due) await anonymise(id, url);
    await db
      .delete(t.alerts)
      .where(
        and(
          eq(t.alerts.channel, 'email'),
          or(
            and(
              isNull(t.alerts.confirmedAt),
              lt(t.alerts.consentedAt, new Date(now.getTime() - 7 * DAY_MS)),
            ),
            lt(t.alerts.stoppedAt, monthsAfter(now, -PRIVACY.minimumMonths)),
            lt(t.alerts.consentedAt, monthsAfter(now, -PRIVACY.retentionMonths)),
          ),
        ),
      );
    // Email follows age the same way as email alerts.
    await db
      .delete(t.follows)
      .where(
        and(
          eq(t.follows.channel, 'email'),
          or(
            and(
              isNull(t.follows.confirmedAt),
              lt(t.follows.consentedAt, new Date(now.getTime() - 7 * DAY_MS)),
            ),
            lt(t.follows.stoppedAt, monthsAfter(now, -PRIVACY.minimumMonths)),
            lt(t.follows.consentedAt, monthsAfter(now, -PRIVACY.retentionMonths)),
          ),
        ),
      );
    // And the newsletter: one address, no person's record.
    await db
      .delete(t.subscribers)
      .where(
        or(
          and(
            isNull(t.subscribers.confirmedAt),
            lt(t.subscribers.consentedAt, new Date(now.getTime() - 7 * DAY_MS)),
          ),
          lt(t.subscribers.stoppedAt, monthsAfter(now, -PRIVACY.minimumMonths)),
          lt(t.subscribers.consentedAt, monthsAfter(now, -PRIVACY.retentionMonths)),
        ),
      );
    await db
      .delete(t.otpChallenges)
      .where(lt(t.otpChallenges.createdAt, new Date(now.getTime() - 2 * DAY_MS)));
    await db
      .delete(t.accessLog)
      .where(lt(t.accessLog.createdAt, monthsAfter(now, -(PRIVACY.minimumMonths + 1))));
    await db
      .delete(t.browsingEvents)
      .where(lt(t.browsingEvents.at, monthsAfter(now, -(PRIVACY.minimumMonths + 1))));
  }
  return { erased: due.length };
}
