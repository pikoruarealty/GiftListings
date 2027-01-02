/** Plain words out of feeds and pages, and whether two items are one story. */

const NAMED: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  hellip: '…',
};

export const decodeEntities = (text: string): string =>
  text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] !== '#') return NAMED[code.toLowerCase()] ?? whole;
    const n = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : +code.slice(1);
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : whole;
  });

/** Text with no tags, however they were escaped, and single spaces. */
export const plainText = (html: string): string =>
  decodeEntities(
    decodeEntities(html)
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
      .replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<\/?(b|i|em|strong)\b[^>]*>/gi, '')
      .replace(/<[^>]*>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .trim();

const TRACKING = /^(utm_|fbclid$|gclid$|mc_|igshid$|ref$|ref_src$)/i;

/** An https or http address without tracking, or null when it is neither. */
export function cleanUrl(value: string): string | null {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  for (const key of [...url.searchParams.keys()]) {
    if (TRACKING.test(key)) url.searchParams.delete(key);
  }
  url.hash = '';
  return url.toString();
}

/** What two addresses of one page have in common: no scheme, "www" or closing slash. */
export const urlKey = (url: string): string =>
  url
    .replace(/^https?:\/\/(www\.)?/i, '')
    .replace(/\/+(?=\?|$)/, '')
    .replace(/^[^/?]+/, (host) => host.toLowerCase());

const EMPTY_WORDS = new Set(
  'the and for with from that this its are was has have will new amid into over after says said'.split(
    ' ',
  ),
);

const words = (title: string): Set<string> =>
  new Set(
    (title.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter(
      (w) => (w.length > 2 || /\d/.test(w)) && !EMPTY_WORDS.has(w),
    ),
  );

/** How much of two titles' words they share, from 0 to 1. Short titles never match. */
export function alike(a: string, b: string, least = 4): number {
  const [x, y] = [words(a), words(b)];
  if (Math.min(x.size, y.size) < least) return 0;
  let shared = 0;
  for (const word of x) if (y.has(word)) shared += 1;
  return shared / (x.size + y.size - shared);
}

/** Words nearly every headline here uses: they say nothing of which story it is. */
const HERE = new Set(
  'gift city ifsc ifsca india indian gujarat gandhinagar international financial services service centres centre authority'.split(
    ' ',
  ),
);

/** "recognised", "recognized" and "recognises" are one word. */
function stem(word: string): string {
  let out = word.replace(/is(?=e|a)/, 'iz');
  const ending = ['ing', 'ed', 'es', 's'].find(
    (e) => out.endsWith(e) && out.length - e.length >= 4,
  );
  if (ending) out = out.slice(0, -ending.length);
  return out.length > 4 && out.endsWith('e') ? out.slice(0, -1) : out;
}

/** The words that tell one story from another. " - Economic Times" says who wrote it, and goes. */
export function storyWords(title: string): Set<string> {
  const headline = title.replace(/\s+[-|–]\s+[^-|–]{2,40}$/, '');
  return new Set([...words(headline)].filter((w) => !HERE.has(w)).map(stem));
}

const shared = (a: Set<string>, b: Set<string>) => [...a].filter((w) => b.has(w)).length;

/** A headline that says something changed is news of its own, however like the earlier one. */
const CHANGED = /^(postpon|reschedul|cancel|defer|delay|extend|extension|revis|mov$|shift$|date$)/;
const saysChange = (w: Set<string>) => [...w].some((word) => CHANGED.test(word));

/**
 * One story under two headlines, as their `storyWords` show it. Two official documents are one only
 * where the words are the same but for one: "Regulations" for banks and for funds must both stay.
 */
export function sameStory(a: Set<string>, b: Set<string>, documents = false): boolean {
  const both = shared(a, b);
  const all = a.size + b.size - both;
  if (documents) return both >= 3 && both === Math.min(a.size, b.size) && all - both <= 1;
  if (both === all) return both >= 2;
  if (saysChange(a) !== saysChange(b)) return false;
  return both >= 3 && both / all >= 0.3;
}

/** One event under two names. On the very same days, less likeness is enough. */
export function sameEvent(a: string, b: string, sameDays: boolean): boolean {
  const [x, y] = [storyWords(a), storyWords(b)];
  const both = shared(x, y);
  return both >= 1 && both / (x.size + y.size - both) >= (sameDays ? 0.4 : 0.6);
}
