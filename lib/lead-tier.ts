/**
 * How ready a lead looks: Hot, Warm or Early (user, 2026-12-30). A lead is someone who gave a
 * number through a button on the site; the level comes from how much they did and how long they
 * spent. Points by fixed rules, always with the reasons, for our admin only, never sent to the
 * CRM. Worked out when read, so a change here applies to every lead at once. Change the rules
 * here and nowhere else.
 */
import type { EnquiryKind, EnquiryStatus, SiteVisitStatus } from '../data/types';
import { duration } from './analytics/format';

export type Tier = 'hot' | 'warm' | 'early';

export const HOT_POINTS = 12;
export const WARM_POINTS = 5;
/** Requests this recent count in full, and browsing is read this far back. */
export const RECENT_DAYS = 30;

export const POINTS = {
  /** A site visit, quotation or virtual tour asked for: each kind once. */
  request: 5,
  oldRequest: 2,
  /** A price sheet or unit list opened. */
  prices: 3,
  /** A brochure or a question, when nothing above. */
  other: 1,
  /** Each project asked about after the first, up to `projects` of them. */
  project: 2,
  projects: 2,
  /** Each day they came back after the first, up to `days` of them. */
  day: 2,
  days: 3,
  /** One point for this many project pages opened or taps on them, up to `max`. */
  views: { each: 2, max: 4 },
  taps: { each: 4, max: 4 },
  /** A tap on Call or WhatsApp. */
  contact: 3,
  /** One point for this many seconds on the site, up to `max`. */
  time: { each: 120, max: 8 },
};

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
  seconds: number;
  /** Projects looked at, the longest first. */
  projects: { name: string; views: number; seconds: number }[];
  /** Taps on a project's own things: save, share, photos, files, units. */
  taps: number;
  /** Taps on Call or WhatsApp. */
  contacts: number;
}

export interface Ranked {
  tier: Tier;
  points: number;
  reasons: string[];
}

const DAY_MS = 24 * 60 * 60_000;
/** Requests taken back, or closed as not wanted, count for nothing. */
const DROPPED = ['cancelled', 'closed_lost', 'spam'];

const ASKS = [
  { is: (l: TierLead) => l.kind === null, what: 'a site visit' },
  { is: (l: TierLead) => l.kind === 'quotation', what: 'a quotation' },
  { is: (l: TierLead) => l.kind === 'virtual_tour', what: 'a virtual tour' },
];
const OPENED_PRICES: (EnquiryKind | null)[] = ['price_details', 'units'];

export function tierOf(leads: TierLead[], browsing: TierBrowsing | null, now: Date): Ranked {
  const live = leads.filter((l) => !DROPPED.includes(l.status));
  const recent = (l: TierLead) => now.getTime() - Date.parse(l.createdAt) <= RECENT_DAYS * DAY_MS;
  let points = 0;
  const reasons: string[] = [];
  const add = (n: number, why: string) => {
    if (n < 1) return;
    points += n;
    reasons.push(`+${n} ${why}`);
  };

  if (!live.length) reasons.push('Every request was cancelled or closed as not wanted');
  for (const ask of ASKS) {
    const made = live.filter(ask.is);
    if (!made.length) continue;
    if (made.some(recent)) add(POINTS.request, `Asked for ${ask.what}`);
    else add(POINTS.oldRequest, `Asked for ${ask.what} over ${RECENT_DAYS} days ago`);
  }
  if (live.some((l) => OPENED_PRICES.includes(l.kind))) {
    add(POINTS.prices, 'Opened a price sheet or unit list');
  }
  if (!points && live.length) add(POINTS.other, 'Opened a brochure or asked a question');
  const projects = new Set(live.map((l) => l.projectSlug)).size;
  add(Math.min(projects - 1, POINTS.projects) * POINTS.project, `Asked about ${projects} projects`);

  if (!browsing) {
    reasons.push(`No browsing record in the last ${RECENT_DAYS} days: only requests count`);
  } else {
    const views = browsing.projects.reduce((sum, p) => sum + p.views, 0);
    add(
      Math.min(Math.floor(browsing.seconds / POINTS.time.each), POINTS.time.max),
      `Spent ${duration(browsing.seconds)} on the site`,
    );
    add(Math.min(browsing.days - 1, POINTS.days) * POINTS.day, `Came on ${browsing.days} days`);
    add(
      Math.min(Math.floor(views / POINTS.views.each), POINTS.views.max),
      `Opened project pages ${views} times`,
    );
    add(
      Math.min(Math.floor(browsing.taps / POINTS.taps.each), POINTS.taps.max),
      `Tapped ${browsing.taps} times on projects`,
    );
    if (browsing.contacts) add(POINTS.contact, 'Tapped Call or WhatsApp');
  }

  const tier = points >= HOT_POINTS ? 'hot' : points >= WARM_POINTS ? 'warm' : 'early';
  return { tier, points, reasons };
}
