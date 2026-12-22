import type { Attribution, ConsentPurpose, ConsentRecord } from '@/data/types';
import type { Contact } from '@/data/repositories/device-store';
import { CONSENT_VERSION } from '@/lib/config/consent';

/** What every lead form needs to know about the project, and what it records. */

export interface LeadProject {
  id: string;
  slug: string;
  name: string;
}

export interface LeadUnit {
  id: string;
  label: string;
}

/** The tick given just now, to be remembered. */
export function newContact(name: string | null): Contact {
  return {
    name,
    consentVersion: CONSENT_VERSION,
    consentAt: new Date().toISOString(),
    consentPageUrl: window.location.href,
  };
}

/** Each lead records when and where the visitor actually ticked the box. */
export function consentRecord(purpose: ConsentPurpose, contact: Contact): ConsentRecord {
  return {
    purpose,
    consentTextVersion: contact.consentVersion,
    acceptedAt: contact.consentAt,
    pageUrl: contact.consentPageUrl,
  };
}

export function attribution(): Attribution {
  const q = new URLSearchParams(window.location.search);
  return {
    utmSource: q.get('utm_source') ?? undefined,
    utmMedium: q.get('utm_medium') ?? undefined,
    utmCampaign: q.get('utm_campaign') ?? undefined,
    utmContent: q.get('utm_content') ?? undefined,
    landingUrl: window.location.href,
    referrer: document.referrer || undefined,
  };
}
