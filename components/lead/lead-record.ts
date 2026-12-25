import type { Attribution, ConsentPurpose, ConsentRecord } from '@/data/types';
import type { Contact } from '@/data/repositories/device-store';
import { CONSENT_VERSION, type Language } from '@/lib/config/consent';
import { captureAttribution } from '@/lib/attribution';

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

/** The ticks given just now, to be remembered. */
export function newContact(
  name: string | null,
  choice: { language: Language; offers: boolean },
): Contact {
  return {
    name,
    consentVersion: CONSENT_VERSION,
    consentAt: new Date().toISOString(),
    consentPageUrl: window.location.href,
    ...choice,
  };
}

/** Each lead records when and where the visitor actually ticked the box. */
export function consentRecord(
  purpose: ConsentPurpose,
  contact: Contact,
  /** The optional tick, when it was given or taken back on this form. */
  marketing?: ConsentRecord['marketing'],
): ConsentRecord {
  return {
    purpose,
    consentTextVersion: contact.consentVersion,
    acceptedAt: contact.consentAt,
    pageUrl: contact.consentPageUrl,
    language: contact.language,
    marketing,
  };
}

export function attribution(): Attribution {
  return captureAttribution();
}
