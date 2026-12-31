import type { Attribution, ConsentRecord, EnquiryInput, SiteVisitInput } from '@/data/types';
import { CONSENT_VERSION, isLanguage } from '@/lib/config/consent';
import { isRequest, REQUEST_KINDS } from '@/lib/enquiry';
import { isValidMobileE164 } from '@/lib/phone';
import { visitDays, type VisitDay } from '@/lib/visit-slots';
import { unitChoice } from '@/lib/project';

/**
 * Checks a lead before it is stored. The request can be forged, so lengths are capped, the
 * project and unit are read from the catalogue and anything unexpected is refused.
 */

export interface KnownProject {
  id: string;
  slug: string;
  name: string;
  configurations: { id: string; label: string }[];
}

const KINDS = [
  'price_details',
  'brochure',
  'units',
  'callback',
  'whatsapp',
  'general',
  ...REQUEST_KINDS,
];
const PURPOSES = ['enquiry', 'site_visit'];

export class LeadInputError extends Error {}

function refuse(what: string): never {
  // Names the field only: the value is personal data and errors get logged.
  throw new LeadInputError(`Invalid ${what}.`);
}

/** Trimmed and capped; null when empty or not text. */
function clip(value: unknown, max: number): string | null {
  return typeof value === 'string' ? value.trim().slice(0, max) || null : null;
}

function consentOf(consent: ConsentRecord | undefined): ConsentRecord {
  if (!consent || !PURPOSES.includes(consent.purpose)) refuse('consent');
  // Agreement to old wording is not agreement to this one: the form asks again.
  if (consent.consentTextVersion !== CONSENT_VERSION) refuse('consent');
  if (!isLanguage(consent.language)) refuse('consent');
  const marketing = consent.marketing;
  if (marketing !== undefined && marketing !== 'granted' && marketing !== 'withdrawn') {
    refuse('consent');
  }
  return {
    purpose: consent.purpose,
    consentTextVersion: CONSENT_VERSION,
    // The server stamps the time when it stores it: the browser's clock is not evidence.
    acceptedAt: new Date().toISOString(),
    pageUrl: clip(consent.pageUrl, 500) ?? '',
    language: consent.language,
    marketing,
  };
}

function attributionOf(a: Attribution | undefined): Attribution {
  const out: Attribution = {};
  const keys = ['utmSource', 'utmMedium', 'utmCampaign', 'utmContent', 'landingUrl', 'referrer'];
  for (const key of keys as (keyof Attribution)[]) {
    const value = clip(a?.[key], 500);
    if (value) out[key] = value;
  }
  return out;
}

function common(input: EnquiryInput | SiteVisitInput, project: KnownProject | null) {
  if (!isValidMobileE164(input.token?.phoneE164)) refuse('phone number');
  if (!project || project.id !== input.projectId) refuse('project');
  const picked = Array.isArray(input.configurationIds) ? input.configurationIds : [];
  const units = project.configurations.filter((c) => picked.includes(c.id));
  return {
    token: input.token,
    projectId: project.id,
    projectSlug: project.slug,
    projectName: project.name,
    configurationIds: units.map((u) => u.id),
    configurationLabels: units.map((u) => unitChoice(u)),
    email: clip(input.email, 200),
    consent: consentOf(input.consent),
    attribution: attributionOf(input.attribution),
  };
}

export function checkEnquiry(input: EnquiryInput, project: KnownProject | null): EnquiryInput {
  if (!KINDS.includes(input.kind)) refuse('kind');
  const name = clip(input.name, 100);
  if (isRequest(input.kind) && !name) refuse('name');
  return {
    ...common(input, project),
    kind: input.kind,
    name,
    message: clip(input.message, 1000),
  };
}

export function checkSiteVisit(
  input: SiteVisitInput,
  project: KnownProject | null,
  now: Date,
  /** The times that were on offer: the CRM's and our own hours. */
  days: VisitDay[] = visitDays(now),
): SiteVisitInput {
  const name = clip(input.name, 100);
  if (!name) refuse('name');
  const offered = days.some((d) => d.slots.some((s) => s.iso === input.scheduledAt));
  if (!offered) refuse('visit time');
  return {
    ...common(input, project),
    name,
    scheduledAt: input.scheduledAt,
    notes: clip(input.notes, 1000),
  };
}
