/**
 * What the admin reads and changes about leads. Every field is personal data: nothing here logs,
 * and every caller has already passed `requireAdmin`.
 */
import { count, desc, eq, inArray } from 'drizzle-orm';
import type { AdminLead, FollowUp } from '../types';
import { getDb } from './client';
import * as t from './schema';

/** The newest of each kind that one screen holds. */
export const LEAD_LIMIT = 500;

export async function listLeads(url?: string): Promise<{ leads: AdminLead[]; total: number }> {
  const { db } = getDb(url);
  const [asked, visits, [askedAll], [visitsAll]] = await Promise.all([
    db
      .select()
      .from(t.enquiries)
      .innerJoin(t.customers, eq(t.enquiries.customerId, t.customers.id))
      .orderBy(desc(t.enquiries.createdAt))
      .limit(LEAD_LIMIT),
    db
      .select()
      .from(t.siteVisits)
      .innerJoin(t.customers, eq(t.siteVisits.customerId, t.customers.id))
      .orderBy(desc(t.siteVisits.createdAt))
      .limit(LEAD_LIMIT),
    db.select({ n: count() }).from(t.enquiries),
    db.select({ n: count() }).from(t.siteVisits),
  ]);

  const people = [...new Set([...asked, ...visits].map((r) => r.customer.id))];
  const consents = people.length
    ? await db
        .select()
        .from(t.consentLog)
        .where(inArray(t.consentLog.customerId, people))
        .orderBy(desc(t.consentLog.acceptedAt), desc(t.consentLog.createdAt))
    : [];

  /** The latest of each thing this person agreed to. */
  const agreed = (customerId: string): AdminLead['consents'] => {
    const latest = new Map<string, AdminLead['consents'][number]>();
    for (const c of consents) {
      if (c.customerId !== customerId || latest.has(c.purpose)) continue;
      latest.set(c.purpose, {
        purpose: c.purpose,
        version: c.consentTextVersion,
        acceptedAt: c.acceptedAt.toISOString(),
        granted: c.granted,
      });
    }
    return [...latest.values()];
  };

  const shared = (
    r: (typeof asked)[number]['enquiry'] | (typeof visits)[number]['site_visit'],
    person: (typeof asked)[number]['customer'],
  ) => ({
    id: r.id,
    name: person.name,
    phone: person.phoneE164,
    email: person.email,
    phoneVerified: !!person.phoneVerifiedAt,
    projectSlug: r.projectSlug,
    projectName: r.projectName,
    configurationLabel: r.configurationLabel,
    createdAt: r.createdAt.toISOString(),
    followUp: r.followUp,
    crm: r.crmSyncStatus,
    status: r.status,
    advisor: r.crmAdvisor,
    crmError: r.crmError,
    attribution: {
      utmSource: r.utmSource ?? undefined,
      utmMedium: r.utmMedium ?? undefined,
      utmCampaign: r.utmCampaign ?? undefined,
      utmContent: r.utmContent ?? undefined,
      landingUrl: r.landingUrl ?? undefined,
      referrer: r.referrer ?? undefined,
    },
    consents: agreed(person.id),
    doNotContact: !!person.doNotContactAt,
  });

  const leads: AdminLead[] = [
    ...asked.map(({ enquiry: r, customer }): AdminLead => ({
      ...shared(r, customer),
      reference: `GL-${r.number}`,
      type: 'enquiry',
      kind: r.kind,
      status: r.cancelledAt ? 'cancelled' : r.status,
      note: r.message,
      scheduledAt: null,
    })),
    ...visits.map(({ site_visit: r, customer }): AdminLead => ({
      ...shared(r, customer),
      reference: `SV-${r.number}`,
      type: 'site_visit',
      kind: null,
      note: r.notes,
      scheduledAt: r.scheduledAt.toISOString(),
    })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return { leads, total: askedAll!.n + visitsAll!.n };
}

/** False when there is no such lead. */
export async function setFollowUp(
  type: AdminLead['type'],
  id: string,
  followUp: FollowUp,
  url?: string,
): Promise<boolean> {
  const table = type === 'site_visit' ? t.siteVisits : t.enquiries;
  const changed = await getDb(url)
    .db.update(table)
    .set({ followUp, updatedAt: new Date() })
    .where(eq(table.id, id))
    .returning({ id: table.id });
  return changed.length > 0;
}
