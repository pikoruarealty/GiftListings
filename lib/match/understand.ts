/**
 * A typed search to a /listings address, so what was understood shows as filters that can each
 * be removed. Fixed rules first; a model is asked only when they leave words unexplained.
 */
import { listingsHref, parseListingsParams, type ListingsParams } from '@/lib/listings-params';
import type { Mode, OfferMode } from '@/data/types';
import { foundSomething, parseSentence, type Understood, type Vocabulary } from './parse';

export interface Readers {
  vocabulary: Vocabulary;
  /** The sides on which the words name a project, developer or block. */
  namedIn(text: string): Promise<Mode[]>;
  /** The model, when switched on. Null when it cannot help. */
  model?: (sentence: string) => Promise<Understood | null>;
}

const union = <T>(a: T[], b: T[]) => [...new Set([...a, ...b])];
const monthly = (offer: OfferMode | undefined) => offer === 'rent' || offer === 'lease';

/** What the sentence says over what was already picked in the search bar. */
function merge(base: ListingsParams, found: Understood): ListingsParams {
  const mode = found.mode ?? base.mode;
  const same = mode === base.mode;
  // Home types, budgets and sizes mean something else on the other side.
  const kept = same
    ? base
    : { ...parseListingsParams({ mode }), blockSlugs: base.blockSlugs, q: base.q };
  const carried: OfferMode | undefined =
    base.offer && !same && monthly(base.offer)
      ? mode === 'commercial'
        ? 'lease'
        : 'rent'
      : base.offer;
  const offer = found.offer ?? carried;
  const newBudget = found.minPriceInr != null || found.maxPriceInr != null;
  const sameScale = monthly(offer) === monthly(base.offer);
  const budget: Pick<ListingsParams, 'minPriceInr' | 'maxPriceInr'> = newBudget
    ? found
    : sameScale
      ? kept
      : {};

  return {
    ...kept,
    mode,
    offer,
    stages: union(kept.stages, found.stages),
    bedrooms: mode === 'residential' ? union(kept.bedrooms, found.bedrooms) : [],
    kinds: union(kept.kinds, found.kinds),
    blockSlugs: union(kept.blockSlugs, found.blockSlugs),
    developerSlug: found.developerSlug ?? kept.developerSlug,
    zone: mode === 'commercial' ? (found.zone ?? kept.zone) : undefined,
    minPriceInr: budget.minPriceInr,
    maxPriceInr: budget.maxPriceInr,
    minAreaSqft: found.minAreaSqft ?? kept.minAreaSqft,
    maxAreaSqft: found.maxAreaSqft ?? kept.maxAreaSqft,
    maxMetroKm: found.maxMetroKm ?? kept.maxMetroKm,
    possessionYear: found.possessionYear ?? kept.possessionYear,
    features: union(kept.features, found.features),
    reraOnly: kept.reraOnly || found.reraOnly,
    // "Near" a place is a short walk to it.
    commute: found.near ? { to: found.near, travelMode: 'walk', maxMinutes: 15 } : kept.commute,
    page: 1,
  };
}

const href = (p: ListingsParams, asked?: string, unused: string[] = []) => {
  const url = listingsHref(p);
  if (!asked) return url;
  const note = new URLSearchParams({ asked });
  if (unused.length) note.set('unused', unused.join(', '));
  return `${url}${url.includes('?') ? '&' : '?'}${note}`;
};

/** `picked` is the /listings query string of what the search bar already has chosen. */
export async function understand(
  sentence: string,
  picked: string,
  { vocabulary, namedIn, model }: Readers,
): Promise<string> {
  const text = sentence.trim().replace(/\s+/g, ' ').slice(0, 200);
  const base = parseListingsParams(Object.fromEntries(new URLSearchParams(picked)));
  if (!text) return href(base);

  let found = parseSentence(text, vocabulary);
  let q = found.projectName;
  let sides: Mode[] = q ? await namedIn(q) : [];
  // Words no rule knows may still be part of a name.
  if (found.rest.length) {
    const words = found.rest.join(' ');
    const named = await namedIn(words);
    if (named.length) {
      q = [q, words].filter(Boolean).join(' ');
      found = { ...found, rest: [] };
      sides = named;
    } else if (model) {
      found = (await model(text)) ?? found;
      q = found.projectName;
      sides = q ? await namedIn(q) : [];
    }
  }

  if (!foundSomething(found)) {
    // A name on its own is an ordinary search; words nobody understood are searched as they are.
    return href({ ...base, mode: sideOf(base.mode, sides), q: q ?? text, page: 1 });
  }
  const read = {
    ...found,
    mode: found.mode ?? (sides.length ? sideOf(base.mode, sides) : undefined),
  };
  return href({ ...merge(base, read), q }, text, [...found.skipped, ...found.rest]);
}

const sideOf = (current: Mode, sides: Mode[]): Mode =>
  !sides.length || sides.includes(current) ? current : sides[0]!;
