import type { Attribution } from '@/data/types';

/**
 * Where a visitor came from, kept on the device so it survives moving between pages and new tabs.
 * A visit from a campaign link replaces what is held; an ordinary page load never does.
 */

const KEY = 'gift_listings_campaign_v1';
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

/** Browser only. Notes this page load and returns what a lead sent now should carry. */
export function captureAttribution(): Attribution {
  const seen = readAttribution(window.location.href, document.referrer);
  try {
    const held = JSON.parse(window.localStorage.getItem(KEY) ?? 'null') as HeldAttribution | null;
    const next = nextAttribution(held, seen, Date.now());
    window.localStorage.setItem(KEY, JSON.stringify(next));
    return next.attribution;
  } catch {
    // Storage blocked: this page is all that is known.
    return seen;
  }
}
