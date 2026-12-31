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
