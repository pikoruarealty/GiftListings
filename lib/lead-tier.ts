/**
 * How ready a lead looks: Hot, Warm or Early, by fixed rules and always with the reasons
 * (user, 2026-12-30). For our admin only, never sent to the CRM. Worked out when it is read, so
 * a change here applies to every lead at once. Change the rules here and nowhere else.
 */
import type { EnquiryKind, EnquiryStatus, SiteVisitStatus } from '@/data/types';

export type Tier = 'hot' | 'warm' | 'early';

/** A request this recent is Hot; an older one is Warm. */
export const HOT_DAYS = 30;
/** Separate days on the site that count as coming back, and as coming back often. */
export const RETURN_DAYS = 2;
export const OFTEN_DAYS = 3;
/** Views of one project that show a real interest in it. */
export const REPEAT_VIEWS = 3;

export interface TierLead {
  /** Null for a site visit. */
  kind: EnquiryKind | null;
  status: EnquiryStatus | SiteVisitStatus | 'cancelled';
  createdAt: string;
  projectSlug: string;
}

/** What this person's browser did, where they accepted the record. Recent days only. */
export interface TierBrowsing {
  /** Separate India dates with anything on them. */
  days: number;
  /** Project pages opened, most viewed first. */
  projects: { name: string; views: number }[];
  /** Taps on Call or WhatsApp. */
  taps: number;
}

export interface Ranked {
  tier: Tier;
  reasons: string[];
}

const DAY_MS = 24 * 60 * 60_000;
/** Requests taken back, or closed as not wanted, say nothing about readiness. */
const DROPPED = ['cancelled', 'closed_lost', 'spam'];

const ASKS = [
  { is: (l: TierLead) => l.kind === null, what: 'a site visit' },
  { is: (l: TierLead) => l.kind === 'quotation', what: 'a quotation' },
  { is: (l: TierLead) => l.kind === 'virtual_tour', what: 'a virtual tour' },
];
const OPENED_PRICES: (EnquiryKind | null)[] = ['price_details', 'units'];

export function tierOf(leads: TierLead[], browsing: TierBrowsing | null, now: Date): Ranked {
  const live = leads.filter((l) => !DROPPED.includes(l.status));
  if (!live.length) {
    return {
      tier: 'early',
      reasons: ['Every request was cancelled or closed as not wanted'],
    };
  }
  const recent = (l: TierLead) => now.getTime() - Date.parse(l.createdAt) <= HOT_DAYS * DAY_MS;

  const hot: string[] = [];
  const warm: string[] = [];
  for (const ask of ASKS) {
    const made = live.filter(ask.is);
    if (!made.length) continue;
    if (made.some(recent)) hot.push(`Asked for ${ask.what} in the last ${HOT_DAYS} days`);
    else warm.push(`Asked for ${ask.what} more than ${HOT_DAYS} days ago`);
  }

  const prices = live.filter((l) => OPENED_PRICES.includes(l.kind));
  const often = !!browsing && browsing.days >= OFTEN_DAYS;
  if (prices.length) {
    if (often && prices.some(recent)) {
      hot.push(`Opened prices or units and came on ${browsing.days} days`);
    } else warm.push('Opened a price sheet or unit list');
  }

  const projects = new Set(live.map((l) => l.projectSlug)).size;
  if (projects > 1) warm.push(`Asked about ${projects} projects`);

  if (browsing) {
    if (browsing.days >= RETURN_DAYS)
      warm.push(`Came on ${browsing.days} separate days in the last ${HOT_DAYS}`);
    for (const p of browsing.projects.filter((p) => p.views >= REPEAT_VIEWS)) {
      warm.push(`Looked at ${p.name} ${p.views} times`);
    }
    if (browsing.taps) warm.push('Tapped Call or WhatsApp');
  }

  if (hot.length) return { tier: 'hot', reasons: [...hot, ...warm] };
  if (warm.length) return { tier: 'warm', reasons: warm };
  return { tier: 'early', reasons: ['Opened a brochure or asked a question, nothing more yet'] };
}
