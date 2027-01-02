/** What a sponsored banner may be, and whether it shows today. Pure. */
import type { AdPlace } from '@/data/types';
import { bannedWord } from '@/lib/rules/wording';

export const AD_PLACES: { value: AdPlace; label: string }[] = [
  { value: 'news', label: 'News, events and articles (at the side)' },
  { value: 'search', label: 'Search results' },
  { value: 'guide', label: 'Guide pages' },
];

/**
 * The shapes a banner can be (user, 2027-01-02). The picture is cut to one when uploaded, so its
 * stored width and height say which it is and a page keeps its room for it. `show`: the widest it
 * is drawn.
 */
export const AD_SIZES = {
  wide: {
    label: 'Wide (3 : 1)',
    width: 1200,
    height: 400,
    minWidth: 900,
    minHeight: 300,
    show: 896,
  },
  strip: {
    label: 'Thin strip (6 : 1)',
    width: 1200,
    height: 200,
    minWidth: 900,
    minHeight: 150,
    show: 896,
  },
  square: {
    label: 'Square (1 : 1)',
    width: 800,
    height: 800,
    minWidth: 600,
    minHeight: 600,
    show: 320,
  },
  tall: {
    label: 'Tall (1 : 2)',
    width: 600,
    height: 1200,
    minWidth: 360,
    minHeight: 720,
    show: 260,
  },
} as const;

export type AdSize = keyof typeof AD_SIZES;

export const isAdSize = (value: unknown): value is AdSize =>
  typeof value === 'string' && Object.hasOwn(AD_SIZES, value);

/** The shape nearest a stored picture's. */
export function adSizeOf({ width, height }: { width: number; height: number }): AdSize {
  const far = (size: AdSize) =>
    Math.abs(Math.log((width / height) * (AD_SIZES[size].height / AD_SIZES[size].width)));
  return (Object.keys(AD_SIZES) as AdSize[]).reduce((best, size) =>
    far(size) < far(best) ? size : best,
  );
}

export const AD_STATES = {
  running: 'Running',
  later: 'Not started',
  ended: 'Ended',
  off: 'Off',
} as const;

export type AdState = keyof typeof AD_STATES;

export function adState(
  ad: { active: boolean; startsOn: string; endsOn: string },
  today: string,
): AdState {
  if (!ad.active) return 'off';
  if (today < ad.startsOn) return 'later';
  return today > ad.endsOn ? 'ended' : 'running';
}

/** Why it cannot be saved, in the admin's words; null when it can. */
export function adProblem(ad: {
  advertiser: string;
  caption: string;
  alt: string;
  url: string;
  places: AdPlace[];
  startsOn: string;
  endsOn: string;
}): string | null {
  let link: URL | null = null;
  try {
    link = new URL(ad.url);
  } catch {
    /* said below */
  }
  if (link?.protocol !== 'https:') return 'The link must start https://';
  if (!ad.places.length) return 'Pick where it shows.';
  if (ad.endsOn < ad.startsOn) return 'It ends before it starts.';
  const word = bannedWord(ad.advertiser, ad.caption, ad.alt);
  return word ? `It says "${word}", which the site never publishes.` : null;
}
