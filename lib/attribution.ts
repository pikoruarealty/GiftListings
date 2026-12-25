import type { Attribution } from '@/data/types';
import { readChoice } from './privacy-choice';

/**
 * Where a visitor came from, kept on the device so it survives moving between pages and new tabs.
 * A visit from a campaign link replaces what is held; an ordinary page load never does.
 */

const KEY = 'giftcitydekho_campaign_v1';
const KEEP_MS = 30 * 24 * 60 * 60_000;

export interface HeldAttribution {
  attribution: Attribution;
  at: number;
}

export function readAttribution(pageUrl: string, referrer: string): Attribution {
  const url = new URL(pageUrl);
  const tag = (name: string) => url.searchParams.get(name) ?? undefined;
  // Our own pages are not where someone came from.
  const outside = referrer && !referrer.startsWith(`${url.origin}/`) ? referrer : undefined;
  return {
    utmSource: tag('utm_source'),
    utmMedium: tag('utm_medium'),
    utmCampaign: tag('utm_campaign'),
    utmContent: tag('utm_content'),
    landingUrl: pageUrl,
    referrer: outside,
  };
}

export function nextAttribution(
  held: HeldAttribution | null,
  seen: Attribution,
  now: number,
): HeldAttribution {
  const tagged = seen.utmSource || seen.utmMedium || seen.utmCampaign || seen.utmContent;
  if (!tagged && held && now - held.at < KEEP_MS) return held;
  return { attribution: seen, at: now };
}

/** This visit's, held in memory until the visitor says whether it may be kept. */
let pending: HeldAttribution | null = null;

/**
 * Browser only. Notes this page load and returns what a lead sent now should carry: nothing,
 * unless the visitor has accepted campaign tracking (the cookie banner). Until then nothing is
 * stored on the device.
 */
export function captureAttribution(): Attribution {
  const seen = readAttribution(window.location.href, document.referrer);
  const allowed = readChoice()?.campaign === true;
  try {
    const stored = allowed
      ? (JSON.parse(window.localStorage.getItem(KEY) ?? 'null') as HeldAttribution | null)
      : null;
    // What was seen before the answer counts, so accepting later does not lose the campaign.
    pending = nextAttribution(stored ?? pending, seen, Date.now());
    if (allowed) window.localStorage.setItem(KEY, JSON.stringify(pending));
    else window.localStorage.removeItem(KEY);
  } catch {
    // Storage blocked: this visit is all that is known.
    pending = nextAttribution(pending, seen, Date.now());
  }
  return allowed ? pending.attribution : {};
}
