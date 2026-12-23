import type { Attribution, ConsentPurpose, ConsentRecord } from '@/data/types';
import type { Contact } from '@/data/repositories/device-store';
import { CONSENT_VERSION } from '@/lib/config/consent';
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
  return captureAttribution();
}
