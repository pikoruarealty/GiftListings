/**
 * Reads the news sources, adds what is new and about GIFT City, and drafts the events it
 * announces, with the coming events on GIFT City's own list. What official sites say, and the events they announce, go live by themselves
 * (`lib/news/trust`); everything else waits in the admin.
 * One source failing never stops the others. Run hourly by `data/jobs`.
 */
import { and, eq, gte } from 'drizzle-orm';
import {
  eventModelOn,
  readEventFrom,
  type EventPage,
  type ReadEvent,
} from '@/lib/ai/event-reading';
import { addDays, todayInIndia } from '@/lib/dates';
import { aboutGiftCity, headlineNamesGiftCity, mayBeEvent } from '@/lib/news/relevance';
import {
  GIFT_CITY_EVENTS,
  GIFT_CITY_NEWS,
  GIFT_CITY_PAGE,
  IFSCA_PAGE,
  PIB_FEED,
  alertName,
  isAlertsFeed,
  pibPostedOn,
  readAlerts,
  readGiftCity,
  readGiftCityEvents,
  readIfsca,
  readPib,
  readPropShort,
} from '@/lib/news/sources';
import { cleanUrl, plainText, sameEvent, sameStory, storyWords, urlKey } from '@/lib/news/text';
import { isOfficial } from '@/lib/news/trust';
import { NEWS_DAYS, type FoundItem, type NewsSource } from '@/lib/news/types';
import { bannedWord } from '@/lib/rules/wording';
import { fetchPublicText } from '@/lib/security/safe-fetch';
import { getDb } from '../db/client';
import { omit } from '../db/live';
import * as news from '../db/news';
import * as t from '../db/schema';
import { readSetting, writeSetting } from '../db/settings';

/** One story is looked for this many days either side. */
const SAME_STORY_DAYS = 5;
/** Events looked for in one run: each is a paid call. */
const EVENT_READS = 8;
const PROPSHORT = 'https://api.propshort.com/partner/v1';

export const FEEDS_KEY = 'news:google_feeds';
const SINCE_KEY = 'news:propshort_since';
/** GIFT City's events already taken: one a person removes does not come back. */
const GIFT_EVENTS_KEY = 'news:giftcity_events';
export const REPORT_KEY = 'news:report';

export interface SourceReport {
  source: NewsSource;
  /** Null: nothing is set up, so nothing was read. */
  ok: boolean | null;
  added: number;
  note: string;
  /** Google Alerts only: how each feed did. */
  feeds?: { url: string; name: string; ok: boolean; found: number }[];
}

export interface NewsReport {
  at: string;
  sources: SourceReport[];
  events: number;
  eventNote: string;
}

export interface NewsDeps {
  env: NodeJS.ProcessEnv;
  now: () => Date;
  fetchText: (url: string, options?: { maxBytes?: number }) => Promise<string>;
  /** PropShort's API, which needs our key on each request. */
  send: typeof fetch;
  readEvent: ((page: EventPage, today: string) => Promise<ReadEvent | null>) | null;
}

export const newsDeps = (env: NodeJS.ProcessEnv = process.env): NewsDeps => ({
  env,
  now: () => new Date(),
  fetchText: fetchPublicText,
  send: fetch,
  readEvent: eventModelOn(env) ? (page, today) => readEventFrom(page, today, env) : null,
});

export async function googleFeeds(): Promise<string[]> {
  const value = await readSetting(FEEDS_KEY);
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

/** What these two issue are documents; the other sources carry papers' stories. */
const document = (source: string) => source === 'ifsca' || source === 'pib';

type Known = Awaited<ReturnType<typeof news.knownNews>>[number];
type Told = Pick<Known, 'source' | 'title' | 'publishedOn' | 'readOn'>;

/** Whether two items tell one story, by their headlines and days. */
function twice(a: Told, b: Told): boolean {
  const [x, y] = [a.publishedOn ?? a.readOn, b.publishedOn ?? b.readOn];
  if (x < addDays(y, -SAME_STORY_DAYS) || x > addDays(y, SAME_STORY_DAYS)) return false;
  return sameStory(
    storyWords(a.title),
    storyWords(b.title),
    document(a.source) && document(b.source),
  );
}

/** Adds what has not been read before, and fills a headline with PropShort's copy of it. */
async function add(found: FoundItem[], known: Known[], deps: NewsDeps): Promise<number> {
  const today = todayInIndia(deps.now());
  const oldest = addDays(today, -NEWS_DAYS);
  let added = 0;
  for (const item of found) {
    if (item.publishedOn && item.publishedOn < oldest) continue;
    // IFSCA regulates GIFT IFSC, and GIFT City and PropShort pick their own: the rest are checked.
    if (item.source === 'google' && !headlineNamesGiftCity(item.title)) continue;
    if (item.source === 'pib' && !aboutGiftCity(`${item.title} ${item.snippet}`)) continue;
    const key = urlKey(item.url);
    const now = { ...item, readOn: today };
    const held =
      known.find((k) => item.externalId && k.externalId === item.externalId) ??
      known.find((k) => k.urlKey === key) ??
      known.find(
        (k) =>
          // A story a person dismissed does not swallow the document it was about.
          !(document(item.source) && !document(k.source) && k.status === 'archived') &&
          twice(k, now),
      );
    if (held) {
      if (!held.via.includes(item.via)) {
        held.via = [...held.via, item.via];
        await news.updateNews(held.id, { via: held.via });
      }
      // The document itself takes the place of a paper's story about it.
      if (document(item.source) && !document(held.source) && held.urlKey !== key) {
        const official = {
          source: item.source,
          part: item.part,
          url: item.url,
          urlKey: key,
          title: item.title,
          publisher: item.publisher,
          publishedOn: item.publishedOn ?? held.publishedOn,
          status: isOfficial(item.url) ? ('published' as const) : held.status,
        };
        await news.updateNews(held.id, official);
        Object.assign(held, official);
      }
      if (item.source === 'propshort' && held.status !== 'archived') {
        const ours = held.externalId === item.externalId;
        // A correction of theirs, or their summary for a headline still waiting.
        const paper = held.source === 'google' || held.source === 'giftcity';
        if (ours || (paper && held.status === 'draft')) {
          const word = bannedWord(item.title, item.summary);
          await news.updateNews(held.id, {
            source: 'propshort',
            externalId: item.externalId,
            part: item.part,
            title: item.title,
            summary: item.summary,
            publisher: item.publisher,
            publishedOn: item.publishedOn,
            ...(word && !isOfficial(item.url) ? { status: 'draft' } : {}),
          });
        }
      }
      continue;
    }
    let publishedOn = item.publishedOn;
    if (item.source === 'pib') {
      publishedOn = await deps
        .fetchText(item.url)
        .then(pibPostedOn)
        .catch(() => null);
    }
    const values = {
      ...item,
      via: [item.via],
      publishedOn,
      urlKey: key,
      readOn: today,
      status: isOfficial(item.url) ? ('published' as const) : ('draft' as const),
    };
    const id = await news.insertNews(values);
    if (!id) continue;
    known.push({ ...values, id });
    added += 1;
  }
  return added;
}

async function propShortStories(token: string, since: string | null, deps: NewsDeps) {
  const items: FoundItem[] = [];
  const withdrawn: string[] = [];
  let cursor: string | null = null;
  for (let pages = 0; pages < 30; pages += 1) {
    const query = new URLSearchParams({ topic: 'gift-city', limit: '100' });
    // Ten minutes back, so a story changed during the last read is not missed.
    if (since) query.set('updatedSince', new Date(Date.parse(since) - 10 * 60_000).toISOString());
    if (cursor) query.set('cursor', cursor);
    const response = await deps.send(
      `${deps.env.PROPSHORT_API_URL || PROPSHORT}/stories?${query}`,
      { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(30_000) },
    );
    if (!response.ok) throw new Error(`answered ${response.status}`);
    const page = readPropShort(await response.json());
    items.push(...page.items);
    withdrawn.push(...page.withdrawn);
    cursor = page.next;
    if (!cursor) return { items, withdrawn };
  }
  throw new Error('more pages than expected');
}

/** Lists the coming events on GIFT City's own list, each once. */
async function giftCityEvents(deps: NewsDeps): Promise<number> {
  const today = todayInIndia(deps.now());
  const held = await readSetting(GIFT_EVENTS_KEY);
  const taken = Array.isArray(held) ? (held as string[]) : [];
  const found = readGiftCityEvents(
    await deps.fetchText(GIFT_CITY_EVENTS, { maxBytes: 6_000_000 }),
    today,
  );
  let listed = 0;
  for (const event of found) {
    // A changed day is taken again, and waits as a change to the listed event.
    const key = `${event.id}:${event.date}`;
    if (taken.includes(key)) continue;
    const read = {
      title: event.title,
      startsOn: event.date,
      endsOn: event.date,
      venue: null,
      organiser: null,
      website: null,
    };
    const from = { id: null, publisher: 'GIFT City', url: GIFT_CITY_PAGE };
    if (await keepEvent(read, from, today)) listed += 1;
    taken.push(key);
  }
  await writeSetting(GIFT_EVENTS_KEY, taken.slice(-200));
  return listed;
}

const reason = (cause: unknown) =>
  `Not read: ${cause instanceof Error ? cause.message : 'unknown'}.`;

async function readSources(deps: NewsDeps): Promise<SourceReport[]> {
  const known = await news.knownNews();
  const report: SourceReport[] = [];
  const read = async (
    source: NewsSource,
    work: () => Promise<Pick<SourceReport, 'added' | 'note' | 'feeds'>>,
  ) => {
    try {
      report.push({ source, ok: true, ...(await work()) });
    } catch (cause) {
      report.push({ source, ok: false, added: 0, note: reason(cause) });
    }
  };
  const none = (source: NewsSource, note: string) =>
    report.push({ source, ok: null, added: 0, note });

  await read('ifsca', async () => {
    const since = addDays(todayInIndia(deps.now()), -NEWS_DAYS);
    const found = readIfsca(await deps.fetchText(IFSCA_PAGE, { maxBytes: 6_000_000 }), since);
    // The page always holds months of entries: none means it has changed its shape.
    if (!found.length) throw new Error('no entries found on the page');
    return { added: await add(found, known, deps), note: `${found.length} on the page` };
  });

  await read('pib', async () => {
    const found = readPib(await deps.fetchText(PIB_FEED));
    if (!found.length) throw new Error('the feed was empty');
    return { added: await add(found, known, deps), note: `${found.length} releases read` };
  });

  await read('giftcity', async () => {
    const found = readGiftCity(await deps.fetchText(GIFT_CITY_NEWS, { maxBytes: 6_000_000 }));
    if (!found.length) throw new Error('the list was empty');
    const added = await add(found, known, deps);
    const events = await giftCityEvents(deps);
    return {
      added,
      note: `${found.length} on the list${events ? `, ${events} coming event(s) listed` : ''}`,
    };
  });

  const token = deps.env.PROPSHORT_API_TOKEN;
  if (!token) none('propshort', 'Not set up: PROPSHORT_API_TOKEN is empty.');
  else {
    await read('propshort', async () => {
      const startedAt = deps.now().toISOString();
      const since = (await readSetting(SINCE_KEY)) as string | null;
      const { items, withdrawn } = await propShortStories(token, since, deps);
      for (const k of known) {
        if (k.externalId && withdrawn.includes(k.externalId)) await news.dismissNews(k.id);
      }
      const added = await add(items, known, deps);
      await writeSetting(SINCE_KEY, startedAt);
      return { added, note: `${items.length} stories, ${withdrawn.length} taken back` };
    });
  }

  const feeds = (await googleFeeds()).filter(isAlertsFeed);
  if (!feeds.length) none('google', 'Not set up: no alert feeds added.');
  else {
    await read('google', async () => {
      const results = await Promise.all(
        feeds.map(async (url) => {
          try {
            const xml = await deps.fetchText(url);
            return { url, name: alertName(xml), ok: true, items: readAlerts(xml) };
          } catch {
            return { url, name: '', ok: false, items: [] };
          }
        }),
      );
      const read = results.filter((r) => r.ok).length;
      if (!read) throw new Error('no feed answered');
      const found = results.flatMap((r) => r.items);
      return {
        added: await add(found, known, deps),
        note: `${read} of ${feeds.length} feeds read`,
        feeds: results.map((r) => ({
          url: r.url,
          name: r.name,
          ok: r.ok,
          found: r.items.length,
        })),
      };
    });
  }
  return report;
}

const links = (html: string): string[] => [
  ...new Set(
    [...html.matchAll(/<a\b[^>]*href="(https:\/\/[^"]+)"/gi)].flatMap((m) => cleanUrl(m[1]!) ?? []),
  ),
];

/**
 * Brings what was read before up to today's rules: an alert item whose headline does not name
 * GIFT City is dismissed, a repeat is put aside, and what official sites said goes on the site.
 * Only waiting items and repeated documents: what a person took down or published stays so.
 */
async function settleWaiting(deps: NewsDeps): Promise<void> {
  const oldest = addDays(todayInIndia(deps.now()), -NEWS_DAYS);
  const all = (await news.knownNews()).filter((k) => (k.publishedOn ?? k.readOn) >= oldest);
  // What is on the site is kept first, then documents, then whatever was read first.
  const rank = (k: Known) => (k.status === 'published' ? 0 : 2) + (document(k.source) ? 0 : 1);
  const kept: Known[] = [];
  for (const item of all.filter((k) => k.status !== 'archived').sort((a, b) => rank(a) - rank(b))) {
    if (item.status === 'draft' && item.source === 'google' && !headlineNamesGiftCity(item.title)) {
      await news.dismissNews(item.id);
      continue;
    }
    const first =
      item.status === 'draft' || document(item.source)
        ? kept.find((k) => twice(k, item))
        : undefined;
    if (first) {
      const via = [...new Set([...first.via, ...item.via])];
      await news.updateNews(first.id, { via });
      first.via = via;
      await news.foldNews(item.id, first.id);
      continue;
    }
    kept.push(item);
    if (item.status === 'draft' && isOfficial(item.url)) await news.publishNews(item.id);
  }
}

/** The event, or the change to one already listed, that a read page or list calls for. */
async function keepEvent(
  read: ReadEvent,
  item: { id: string | null; publisher: string; url: string },
  today: string,
): Promise<boolean> {
  const db = getDb().db;
  const upcoming = await db.select().from(t.events).where(gte(t.events.endsOn, today));
  const match = upcoming.find((e) =>
    sameEvent(e.title, read.title, e.startsOn === read.startsOn && e.endsOn === read.endsOn),
  );
  // A new event from an official page is listed at once; a change to a listed one still waits.
  const state = isOfficial(item.url) ? ('published' as const) : ('draft' as const);
  const source = {
    sourceName: item.publisher,
    sourceUrl: item.url,
    checkedOn: today,
    newsId: item.id,
  };
  const dates = { startsOn: read.startsOn, endsOn: read.endsOn };
  if (!match) {
    await db.insert(t.events).values({
      title: read.title,
      ...dates,
      venue: read.venue,
      organiser: read.organiser,
      url: read.website ?? item.url,
      publishStatus: state,
      ...source,
    });
    return true;
  }
  // Days inside those listed are a part of the event (its seminars), not a new date for it.
  if (match.startsOn <= read.startsOn && read.endsOn <= match.endsOn) return false;
  if (match.publishStatus !== 'published') {
    await db
      .update(t.events)
      .set({ ...dates, ...source, publishStatus: state, updatedAt: new Date() })
      .where(eq(t.events.id, match.id));
    return true;
  }
  // The site keeps the old dates until a person publishes the change.
  const [waiting] = await db
    .select({ id: t.events.id })
    .from(t.events)
    .where(and(eq(t.events.changesId, match.id), eq(t.events.publishStatus, 'draft')));
  if (waiting) {
    await db
      .update(t.events)
      .set({ ...dates, ...source, updatedAt: new Date() })
      .where(eq(t.events.id, waiting.id));
    return true;
  }
  await db.insert(t.events).values({
    ...omit(match, 'id', 'seq', 'createdAt', 'updatedAt'),
    ...dates,
    ...source,
    venue: read.venue ?? match.venue,
    publishStatus: 'draft',
    changesId: match.id,
  });
  return true;
}

async function draftEvents(deps: NewsDeps): Promise<{ events: number; eventNote: string }> {
  if (!deps.readEvent) {
    return { events: 0, eventNote: 'Events are not read: no AI model is set.' };
  }
  const today = todayInIndia(deps.now());
  const items = await news.newsToCheck(addDays(today, -30), 60);
  const done: string[] = [];
  let events = 0;
  let asked = 0;
  let eventNote = '';
  for (const item of items) {
    // The headline or summary must say so: a passing mention further down is not the subject.
    if (!mayBeEvent(`${item.title} ${item.summary}`)) {
      done.push(item.id);
      continue;
    }
    if (asked >= EVENT_READS) continue;
    asked += 1;
    const html = await deps.fetchText(item.url).catch(() => '');
    const page: EventPage = {
      headline: item.title,
      // A page that cannot be read leaves what the source said of it.
      text: plainText(html) || `${item.summary} ${item.snippet}`,
      links: links(html),
      url: item.url,
    };
    try {
      const read = await deps.readEvent(page, today);
      if (read && (await keepEvent(read, item, today))) events += 1;
      done.push(item.id);
    } catch (cause) {
      eventNote = `Events not read: ${cause instanceof Error ? cause.message : 'unknown'}.`;
      break;
    }
  }
  await news.eventChecked(done);
  return { events, eventNote };
}

export async function readNews(deps: NewsDeps = newsDeps()): Promise<NewsReport> {
  const sources = await readSources(deps);
  await settleWaiting(deps);
  const report = { at: deps.now().toISOString(), sources, ...(await draftEvents(deps)) };
  await writeSetting(REPORT_KEY, report);
  return report;
}

const NAMES: Record<NewsSource, string> = {
  ifsca: 'IFSCA',
  pib: 'PIB',
  giftcity: 'GIFT City',
  propshort: 'PropShort',
  google: 'Google Alerts',
};

export const reportLine = (report: NewsReport): string =>
  [
    ...report.sources.map(
      (s) =>
        `${NAMES[s.source]}: ${s.ok === null ? 'not set up' : s.ok ? `${s.added} new` : s.note}`,
    ),
    `${report.events} event drafts.`,
    report.eventNote,
  ]
    .filter(Boolean)
    .join(' · ');

/** For the job: it failed only when nothing that is set up could be read. */
export const newsOk = (report: NewsReport): boolean => report.sources.some((s) => s.ok === true);
