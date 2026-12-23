/**
 * Writes leads: the person, the consent they gave, and the enquiry or visit. Callers check the
 * input first (data/lead-actions). Nothing here logs: every field is personal data.
 */
import { sql } from 'drizzle-orm';
import type { ConsentRecord, EnquiryInput, SiteVisitInput } from '../types';
import { getDb } from './client';
import * as t from './schema';

/** What the server knows that the visitor's input does not. */
export interface LeadContext {
  userAgent: string | null;
}

type Db = ReturnType<typeof getDb>['db'];
type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
type LeadInput = EnquiryInput | SiteVisitInput;

/** One row per phone number. A name already held is not blanked by a download without one. */
async function saveCustomer(tx: Tx, input: LeadInput): Promise<string> {
  const [row] = await tx
    .insert(t.customers)
    .values({ phoneE164: input.token.phoneE164, name: input.name, email: input.email })
    .onConflictDoUpdate({
      target: t.customers.phoneE164,
      set: {
        name: sql`coalesce(excluded.name, ${t.customers.name})`,
        email: sql`coalesce(excluded.email, ${t.customers.email})`,
        lastSeenAt: new Date(),
      },
    })
    .returning({ id: t.customers.id });
  return row!.id;
}

async function saveConsent(
  tx: Tx,
  customerId: string,
  consent: ConsentRecord,
  context: LeadContext,
) {
  await tx.insert(t.consentLog).values({
    customerId,
    purpose: consent.purpose,
    consentTextVersion: consent.consentTextVersion,
    acceptedAt: new Date(consent.acceptedAt),
    pageUrl: consent.pageUrl,
    userAgent: context.userAgent,
  });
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
    async saveEnquiry(input: EnquiryInput, context: LeadContext) {
      return getDb(url).db.transaction(async (tx) => {
        const customerId = await saveCustomer(tx, input);
        await saveConsent(tx, customerId, input.consent, context);
        const [row] = await tx
          .insert(t.enquiries)
          .values({ ...leadValues(input, customerId), kind: input.kind, message: input.message })
          .returning({ id: t.enquiries.id, number: t.enquiries.number });
        return { id: row!.id, reference: `GL-${row!.number}` };
      });
    },

    async saveSiteVisit(input: SiteVisitInput, context: LeadContext) {
      return getDb(url).db.transaction(async (tx) => {
        const customerId = await saveCustomer(tx, input);
        await saveConsent(tx, customerId, input.consent, context);
        const [row] = await tx
          .insert(t.siteVisits)
          .values({
            ...leadValues(input, customerId),
            scheduledAt: new Date(input.scheduledAt),
            notes: input.notes,
          })
          .returning({ id: t.siteVisits.id, number: t.siteVisits.number });
        return { id: row!.id, reference: `SV-${row!.number}` };
      });
    },
  };
}
