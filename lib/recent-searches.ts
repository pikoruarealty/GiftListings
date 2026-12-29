/**
 * The visitor's last few searches, kept on their device only. A search is what was typed, the
 * /listings filters it became, or both. Pure.
 */
export interface RecentSearch {
  /** What was typed; null when the search was picked from the filters. */
  text: string | null;
  /** The filters in words, in the language they were chosen in; null when only text is known. */
  summary: string | null;
  /** The /listings query without page, order or typed sentence; null for text kept earlier. */
  query: string | null;
  at: string;
}

export const MAX_RECENT_SEARCHES = 8;
/** Changing one filter this soon after a search is the same search, refined. */
const REFINING_MS = 10 * 60_000;

const keyOf = (s: RecentSearch) => s.query ?? `text:${s.text}`;

/** How many filters two queries differ in. */
function changes(a: string, b: string): number {
  const [x, y] = [new URLSearchParams(a), new URLSearchParams(b)];
  return [...new Set([...x.keys(), ...y.keys()])].filter((k) => x.get(k) !== y.get(k)).length;
}

function refines(next: RecentSearch, last: RecentSearch): boolean {
  if (next.query == null || last.query == null) return false;
  if (Date.parse(next.at) - Date.parse(last.at) > REFINING_MS) return false;
  // The same words typed, whatever was then adjusted.
  if (next.text || last.text) return next.text === last.text;
  const side = (q: string) => new URLSearchParams(q).get('mode');
  return side(next.query) === side(last.query) && changes(next.query, last.query) <= 1;
}

/** The newest first, without repeats. */
export function addSearch(list: RecentSearch[], next: RecentSearch): RecentSearch[] {
  const [last, ...older] = list;
  const kept = last && refines(next, last) ? older : list;
  return [next, ...kept.filter((s) => keyOf(s) !== keyOf(next))].slice(0, MAX_RECENT_SEARCHES);
}

/** Where running it again goes; null when only its words are kept, to be read again. */
export function searchHref({ text, query }: RecentSearch): string | null {
  if (query == null) return null;
  const params = new URLSearchParams(query);
  // The search box shows the words again.
  if (text && text !== params.get('q')) params.set('asked', text);
  return `/listings?${params}`;
}

/** What is read back from storage: entries from before this were plain strings. */
export function readSearches(value: unknown): RecentSearch[] {
  if (!Array.isArray(value)) return [];
  const textOr = (v: unknown) => (typeof v === 'string' && v ? v : null);
  return value
    .flatMap((v): RecentSearch[] => {
      if (typeof v === 'string') return v ? [{ text: v, summary: null, query: null, at: '' }] : [];
      if (!v || typeof v !== 'object') return [];
      const entry = v as Partial<RecentSearch>;
      const search = {
        text: textOr(entry.text),
        summary: textOr(entry.summary),
        query: typeof entry.query === 'string' ? entry.query : null,
        at: typeof entry.at === 'string' ? entry.at : '',
      };
      return search.text || search.query ? [search] : [];
    })
    .slice(0, MAX_RECENT_SEARCHES);
}
