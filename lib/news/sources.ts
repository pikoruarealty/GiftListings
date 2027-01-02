/**
 * Reads what each source publishes into one shape. Pure: the job fetches, these only read.
 * Headline, date and link are what we keep; a source's article text is never stored.
 */
import { VIA, type FoundItem } from './types';
import { cleanUrl, decodeEntities, plainText } from './text';

export const IFSCA_PAGE = 'https://ifsca.gov.in/Home/NewSection';
/** The English feed: without `reg` it redirects to the reader's regional language. */
export const PIB_FEED = 'https://www.pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3&reg=3';

/** What GIFT City's own updates page shows, and the public address the page reads it from. */
export const GIFT_CITY_PAGE = 'https://giftgujarat.in/updates';
export const GIFT_CITY_NEWS = 'https://api.giftgujarat.in/api/updates?updateTypes=NEWS';
export const GIFT_CITY_EVENTS = 'https://api.giftgujarat.in/api/updates?updateTypes=EVENTS';

/** Only Google's own alert feeds: an address typed in the admin is fetched by the server. */
export const isAlertsFeed = (url: string): boolean =>
  /^https:\/\/www\.google\.(com|co\.in)\/alerts\/feeds\/\d+\/\d+$/.test(url);

const tag = (xml: string, name: string): string =>
  new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, 'i').exec(xml)?.[1] ?? '';

const day = (value: string): string | null => {
  const found = /^\d{4}-\d{2}-\d{2}/.exec(value.trim());
  return found ? found[0] : null;
};

const words = (value: unknown, most: number): string =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, most) : '';

/** Google wraps each link in its own redirect. */
function behindRedirect(href: string): string | null {
  const url = cleanUrl(href);
  if (!url) return null;
  const parsed = new URL(url);
  if (parsed.hostname.endsWith('google.com') && parsed.pathname === '/url') {
    return cleanUrl(parsed.searchParams.get('url') ?? parsed.searchParams.get('q') ?? '');
  }
  return url;
}

/** What the alert searches for, from the feed's own title: `Google Alert - "GIFT City"`. */
export function alertName(xml: string): string {
  const head = xml.slice(0, xml.search(/<entry\b/i) >>> 0);
  return plainText(tag(head, 'title')).replace(/^Google Alert\s*-\s*/i, '') || 'unnamed alert';
}

/** A Google Alerts feed (Atom). */
export function readAlerts(xml: string): FoundItem[] {
  const via = `Google Alert: ${alertName(xml)}`;
  return [...xml.matchAll(/<entry\b[\s\S]*?<\/entry>/gi)].flatMap(([entry]) => {
    const href = /<link\b[^>]*href="([^"]*)"/i.exec(entry)?.[1];
    const url = href ? behindRedirect(decodeEntities(href)) : null;
    const title = plainText(tag(entry, 'title'));
    if (!url || !title) return [];
    return [
      {
        source: 'google' as const,
        part: 'news' as const,
        externalId: null,
        url,
        title,
        summary: '',
        publisher: new URL(url).hostname.replace(/^www\./, ''),
        publishedOn: day(tag(entry, 'published')),
        snippet: plainText(tag(entry, 'content')).slice(0, 600),
        via,
      },
    ];
  });
}

/** The Press Information Bureau's feed: headlines and links only, with no dates. */
export function readPib(xml: string): FoundItem[] {
  return [...xml.matchAll(/<item\b[\s\S]*?<\/item>/gi)].flatMap(([item]) => {
    const url = cleanUrl(decodeEntities(tag(item, 'link')));
    const title = plainText(tag(item, 'title'));
    if (!url || !title || !/^https:\/\/(www\.)?pib\.gov\.in\//.test(url)) return [];
    return [
      {
        source: 'pib' as const,
        part: 'rules' as const,
        externalId: null,
        url,
        title,
        summary: '',
        publisher: 'Press Information Bureau',
        publishedOn: null,
        snippet: '',
        via: VIA.pib,
      },
    ];
  });
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** "Posted On: 31 DEC 2026" on a release's own page. */
export function pibPostedOn(html: string): string | null {
  const found = /Posted On\s*:\s*(\d{1,2})\s+([A-Z]{3})\w*\s+(\d{4})/i.exec(plainText(html));
  const month = found ? MONTHS.indexOf(found[2]!.toUpperCase()) : -1;
  if (!found || month < 0) return null;
  return `${found[3]}-${String(month + 1).padStart(2, '0')}-${found[1]!.padStart(2, '0')}`;
}

/** What IFSCA issues that bears on people here. Its tenders, jobs and comment piles are left out. */
const IFSCA_TYPES = new Set([
  'Press Release',
  'Circular',
  'Notification',
  'Govt. Notifications',
  'Regulation',
  'Rules',
  'Act',
  'Guidelines',
  'Public Consultation',
  'FAQs',
  'Committee Report',
  'AML Compliance',
  'Bulletin',
  'Annual Reports',
]);

/** IFSCA's "New Section" table: date, type and title, newest first. */
export function readIfsca(html: string, since: string): FoundItem[] {
  return [...html.matchAll(/<tr\b[\s\S]*?<\/tr>/gi)].flatMap(([row]) => {
    const dated = /data-label="Date"[\s\S]*?(\d{2})\/(\d{2})\/(\d{4})/.exec(row);
    const type = plainText(/data-label="Type"[^>]*>([\s\S]*?)<\/td>/.exec(row)?.[1] ?? '');
    const link = /<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i.exec(row);
    if (!dated || !link || !IFSCA_TYPES.has(type)) return [];
    const publishedOn = `${dated[3]}-${dated[2]}-${dated[1]}`;
    const url = cleanUrl(decodeEntities(link[1]!));
    const title = plainText(link[2]!);
    if (publishedOn < since || !url || !title || !url.startsWith('https://ifsca.gov.in/'))
      return [];
    return [
      {
        source: 'ifsca' as const,
        part: 'rules' as const,
        externalId: null,
        url,
        title,
        summary: '',
        publisher: `IFSCA · ${type}`,
        publishedOn,
        snippet: '',
        via: VIA.ifsca,
      },
    ];
  });
}

/** The entries of one of GIFT City's lists that it still shows, named fields only. */
function giftCityRows(body: string) {
  const data = (JSON.parse(body) as { data?: unknown } | null)?.data;
  return (Array.isArray(data) ? data : []).flatMap((entry) => {
    const row = (entry ?? {}) as Record<string, unknown>;
    const id = words(row._id, 100);
    const title = plainText(words(row.title, 300));
    // Some of their entries hold a web address where the headline goes.
    if (!id || !title || /^https?:\/\//i.test(title) || row.isActive === false) return [];
    return [{ id, title, date: day(words(row.date, 40)), url: words(row.url, 2000) }];
  });
}

/** The headlines GIFT City picks for its own site, mostly newspapers'. One with no link is left. */
export function readGiftCity(body: string): FoundItem[] {
  return giftCityRows(body).flatMap((row) => {
    const url = cleanUrl(row.url);
    if (!url) return [];
    return [
      {
        source: 'giftcity' as const,
        part: 'news' as const,
        externalId: row.id,
        url,
        title: row.title,
        summary: '',
        publisher: new URL(url).hostname.replace(/^www\./, ''),
        publishedOn: row.date,
        snippet: '',
        via: VIA.giftcity,
      },
    ];
  });
}

/** GIFT City's events still to come. It names one day and no venue. */
export function readGiftCityEvents(body: string, today: string) {
  return giftCityRows(body).flatMap(({ id, title, date }) =>
    date && date >= today ? [{ id, title, date }] : [],
  );
}

export interface PropShortPage {
  items: FoundItem[];
  /** Stories PropShort has taken back. */
  withdrawn: string[];
  next: string | null;
}

/** One page of `GET /partner/v1/stories` (GIFT_CITY_PARTNER_API.md). Pictures are not taken. */
export function readPropShort(body: unknown): PropShortPage {
  const data = (body ?? {}) as { stories?: unknown; nextCursor?: unknown };
  const page: PropShortPage = {
    items: [],
    withdrawn: [],
    next: typeof data.nextCursor === 'string' ? data.nextCursor : null,
  };
  for (const story of Array.isArray(data.stories) ? data.stories : []) {
    const s = (story ?? {}) as Record<string, unknown> & { source?: Record<string, unknown> };
    const id = words(s.id, 100);
    if (!id) continue;
    if (s.status === 'withdrawn') {
      page.withdrawn.push(id);
      continue;
    }
    const url = cleanUrl(words(s.source?.url, 2000));
    const title = words(s.headline, 300);
    const publisher = words(s.source?.name, 120);
    if (s.status !== 'published' || !url || !title || !publisher) continue;
    const summary = words(s.summary, 700);
    page.items.push({
      source: 'propshort',
      part: s.category === 'regulation' ? 'rules' : 'news',
      externalId: id,
      url,
      title,
      summary,
      publisher,
      publishedOn: day(words(s.source?.publishedAt, 40)),
      snippet: summary,
      via: VIA.propshort,
    });
  }
  return page;
}
