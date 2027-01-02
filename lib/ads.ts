/** What a sponsored banner may be, and whether it shows today. Pure. */
import type { AdPlace } from '@/data/types';
import { bannedWord } from '@/lib/rules/wording';

export const AD_PLACES: { value: AdPlace; label: string }[] = [
  { value: 'news', label: 'News, events and articles' },
  { value: 'search', label: 'Search results' },
  { value: 'guide', label: 'Guide pages' },
];

/** Every banner is this shape, so a page keeps its room for it. */
export const AD_PICTURE = { width: 1200, height: 400, minWidth: 900, minHeight: 300 };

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
