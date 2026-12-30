/** A lead or visit as the CRM's create calls take it. */
import type { Attribution, EnquiryKind } from '@/data/types';

export interface LeadToSend {
  type: 'enquiry' | 'site_visit';
  id: string;
  number: number;
  createdAt: Date;
  name: string | null;
  phone: string;
  email: string | null;
  phoneVerified: boolean;
  projectId: string;
  projectSlug: string;
  projectName: string;
  unitId: string | null;
  unitLabel: string | null;
  attribution: Attribution;
  consent: { textVersion: string; acceptedAt: Date; pageUrl: string } | null;
  kind: EnquiryKind | null;
  message: string | null;
  scheduledAt: Date | null;
}

/** Our kinds the CRM has none for (its spec lists five): sent as a general one that says so. */
const AS_GENERAL: Partial<Record<EnquiryKind, string>> = {
  units: 'Viewed the unit list',
  quotation: 'Quotation requested',
  virtual_tour: 'Virtual tour requested: contact them to fix a time',
};

export function leadPayload(lead: LeadToSend) {
  const visit = lead.type === 'site_visit';
  const attribution = Object.fromEntries(Object.entries(lead.attribution).filter(([, v]) => v));
  return {
    externalId: lead.id,
    reference: `${visit ? 'SV' : 'GL'}-${lead.number}`,
    createdAt: lead.createdAt.toISOString(),
    customer: {
      name: lead.name,
      phone: lead.phone,
      email: lead.email,
      phoneVerified: lead.phoneVerified,
    },
    project: { id: lead.projectId, slug: lead.projectSlug, name: lead.projectName },
    unit: lead.unitId || lead.unitLabel ? { id: lead.unitId, label: lead.unitLabel } : null,
    consent: {
      purpose: lead.type,
      textVersion: lead.consent?.textVersion ?? null,
      // Required by the CRM: the lead was only taken with a tick, so its own time stands in.
      acceptedAt: (lead.consent?.acceptedAt ?? lead.createdAt).toISOString(),
      pageUrl: lead.consent?.pageUrl ?? null,
    },
    attribution: Object.keys(attribution).length ? attribution : null,
    ...(visit
      ? { scheduledAt: lead.scheduledAt!.toISOString(), notes: lead.message }
      : lead.kind && AS_GENERAL[lead.kind]
        ? {
            kind: 'general',
            message: [AS_GENERAL[lead.kind], lead.message].filter(Boolean).join('. '),
          }
        : { kind: lead.kind, message: lead.message }),
  };
}
