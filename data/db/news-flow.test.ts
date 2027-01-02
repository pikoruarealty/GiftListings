/**
 * News from end to end on a real database, with stand-in sources: what official sites say goes
 * live, a paper's waits, its event is drafted, and one approval puts both on the site.
 */
import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { GIFT_CITY_EVENTS, GIFT_CITY_NEWS, IFSCA_PAGE, PIB_FEED } from '@/lib/news/sources';
import { FEEDS_KEY, readNews, type NewsDeps } from '../news/read';
import { getDb } from './client';
import { publishEvent, saveEvent } from './events';
import { omit } from './live';
import {
  dismissNews,
  insertNews,
  listShownNews,
  newsForReview,
  publishNews,
  updateNews,
} from './news';
import * as t from './schema';
import { writeSetting } from './settings';

vi.mock('server-only', () => ({}));

const FEED = 'https://www.google.com/alerts/feeds/1/2';

const entry = (slug: string, title: string) => `<entry><title>${title}</title>
  <link href="https://paper.example/${slug}"/><published>2026-12-30T00:00:00Z</published></entry>`;

const summit = entry('summit', 'Global Fintech Summit comes to GIFT City');
let alerts = summit + entry('gst', 'GIFT City units get GST relief') + entry('other', 'Pune news');
let day = '10 February 2027';
const gift = (id: string, title: string, date: string, url = '') => ({ _id: id, title, date, url });
const giftNews = [gift('n1', 'New bus routes open', '2026-12-30', 'https://paper.example/buses')];
const giftEvents = [
  gift('e1', 'Riverfront Music Night', '2027-01-20'),
  gift('e0', 'Last Year Garba', '2026-10-20'),
];

const deps = (): NewsDeps => ({
  env: { NODE_ENV: 'test' },
  now: () => new Date('2026-12-31T06:00:00Z'),
  fetchText: async (url) => {
    if (url === IFSCA_PAGE) {
      return `<tr><td data-label="Date">29/12/2026</td><td data-label="Type">Circular</td>
        <td><a href="https://ifsca.gov.in/Legal/Index?MId=1">Circular on fund managers</a></td></tr>
        <tr><td data-label="Date">28/12/2026</td><td data-label="Type">Circular</td>
        <td><a href="https://ifsca.gov.in/Legal/Index?MId=2">Guidelines on GST registration</a></td></tr>`;
    }
    if (url === PIB_FEED) {
      return `<item><title>Ministry reviews GIFT City work</title>
        <link>https://pib.gov.in/PressReleaseIframePage.aspx?PRID=9</link></item>`;
    }
    if (url === GIFT_CITY_NEWS) return JSON.stringify({ data: giftNews });
    if (url === GIFT_CITY_EVENTS) return JSON.stringify({ data: giftEvents });
    if (url === FEED) return `<feed><title>Google Alert - "GIFT City"</title>${alerts}</feed>`;
    if (url.includes('PRID=9')) return 'Posted On: 30 DEC 2026';
    return `<p>The Global Fintech Summit will be held on ${day} in GIFT City.</p>`;
  },
  send: async () => new Response('{}', { status: 404 }),
  readEvent: async (page) =>
    page.headline.includes('Summit')
      ? {
          title: 'Global Fintech Summit',
          startsOn: page.text.includes('17') ? '2027-02-17' : '2027-02-10',
          endsOn: page.text.includes('17') ? '2027-02-17' : '2027-02-10',
          venue: null,
          organiser: null,
          website: null,
        }
      : null,
});

const waiting = async () => (await newsForReview()).items.filter((i) => i.status === 'draft');

const listed = () =>
  getDb().db.select().from(t.events).where(eq(t.events.title, 'Global Fintech Summit'));

describe.skipIf(!process.env.DATABASE_URL)('news, end to end', () => {
  beforeAll(async () => {
    const db = getDb().db;
    await db.delete(t.events).where(eq(t.events.title, 'Global Fintech Summit'));
    await db.delete(t.events).where(eq(t.events.title, 'Gift City Marathon Festival'));
    await db.delete(t.newsItems);
    await writeSetting(FEEDS_KEY, [FEED]);
  });

  it('shows official headlines at once, taxes and all, and holds the rest for a person', async () => {
    const report = await readNews(deps());
    expect(report.sources.map((s) => [s.source, s.ok])).toEqual([
      ['ifsca', true],
      ['pib', true],
      ['giftcity', true],
      ['propshort', null],
      ['google', true],
    ]);
    expect(report.events).toBe(1);

    const rules = await listShownNews('rules', '2026-10-01', 10);
    expect(rules.map((r) => [r.title, r.publishedOn])).toEqual([
      ['Ministry reviews GIFT City work', '2026-12-30'],
      ['Circular on fund managers', '2026-12-29'],
      ['Guidelines on GST registration', '2026-12-28'],
    ]);
    expect(await listShownNews('news', '2026-10-01', 10)).toEqual([]);
    const held = await waiting();
    expect(held.map((w) => w.title).sort()).toEqual([
      'GIFT City units get GST relief',
      'Global Fintech Summit comes to GIFT City',
      'New bus routes open',
    ]);
  });

  it('records what each item was found through', async () => {
    const { items } = await newsForReview();
    const of = (start: string) => items.find((i) => i.title.startsWith(start))!.via;
    expect(of('Circular')).toEqual(['IFSCA website']);
    expect(of('Ministry')).toEqual(['PIB feed']);
    expect(of('New bus')).toEqual(['GIFT City website']);
    expect(of('Global')).toEqual(['Google Alert: "GIFT City"']);
  });

  it('releases an official item that was left waiting', async () => {
    const { items } = await newsForReview();
    const circular = items.find((i) => i.title.includes('GST registration'))!;
    await updateNews(circular.id, { status: 'draft' });
    await readNews(deps());
    expect((await listShownNews('rules', '2026-10-01', 10)).map((r) => r.id)).toContain(
      circular.id,
    );
    await dismissNews(circular.id);
    await readNews(deps());
    expect((await listShownNews('rules', '2026-10-01', 10)).map((r) => r.id)).not.toContain(
      circular.id,
    );
  });

  it('adds nothing twice', async () => {
    const report = await readNews(deps());
    expect(report.sources.reduce((n, s) => n + s.added, 0)).toBe(0);
    expect(report.events).toBe(0);
  });

  it('puts the news and its event on the site with one approval', async () => {
    const held = await waiting();
    const item = held.find((w) => w.title.includes('Summit'))!;
    expect((await listed()).map((e) => e.publishStatus)).toEqual(['draft']);
    await publishNews(item.id);
    expect((await listShownNews('news', '2026-10-01', 10)).map((n) => n.id)).toEqual([item.id]);
    expect((await listed()).map((e) => e.publishStatus)).toEqual(['published']);
  });

  it('refuses a headline with a word the site never publishes', async () => {
    const held = await waiting();
    const banned = held.find((w) => w.title.includes('GST'))!;
    await expect(publishNews(banned.id)).rejects.toThrow('never publishes');
    await dismissNews(banned.id);
    expect((await readNews(deps())).sources.reduce((n, s) => n + s.added, 0)).toBe(0);
  });

  it('takes days inside a listed event for a part of it, not a new date', async () => {
    day = '10 February 2027';
    alerts = entry('part', 'Seminars at the Global Fintech Summit in GIFT City');
    await readNews({
      ...deps(),
      readEvent: async () => ({
        title: 'Global Fintech Summit',
        startsOn: '2027-02-10',
        endsOn: '2027-02-10',
        venue: null,
        organiser: null,
        website: null,
      }),
    });
    expect(await listed()).toHaveLength(1);
  });

  it('keeps a listed event’s dates until the change is approved', async () => {
    day = '17 February 2027';
    alerts = entry('moved', 'Global Fintech Summit in GIFT City moves to a new date');
    await readNews(deps());
    let rows = await listed();
    const published = rows.find((e) => e.publishStatus === 'published')!;
    const draft = rows.find((e) => e.publishStatus === 'draft')!;
    expect(published.startsOn).toBe('2027-02-10');
    expect(draft).toMatchObject({ startsOn: '2027-02-17', changesId: published.id });

    await publishEvent(draft.id);
    rows = await listed();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: published.id, startsOn: '2027-02-17', changesId: null });
    // Saving the listed event again leaves it as one row.
    await saveEvent(published.id, {
      ...omit(rows[0]!, 'id', 'seq', 'createdAt', 'updatedAt'),
      publishStatus: 'published',
    });
    expect(await listed()).toHaveLength(1);
  });

  it('drops an alert item whose headline does not name GIFT City, waiting ones too', async () => {
    const passing = entry('bank', 'Bank board approves a share sale');
    alerts = `${passing}<content>Its GIFT City branch is unaffected</content>`;
    expect((await readNews(deps())).sources.reduce((n, s) => n + s.added, 0)).toBe(0);

    // One read before the rule, still waiting.
    await insertNews({
      source: 'google',
      part: 'news',
      externalId: null,
      url: 'https://paper.example/old',
      urlKey: 'paper.example/old',
      title: 'Airline welcomes another aircraft',
      summary: '',
      publisher: 'paper.example',
      publishedOn: '2026-12-30',
      readOn: '2026-12-30',
      snippet: '',
      via: ['Google Alert: "GIFT City"'],
      status: 'draft',
    });
    alerts = '';
    await readNews(deps());
    const { items } = await newsForReview();
    expect(items.find((i) => i.title.startsWith('Airline'))?.status).toBe('archived');
  });

  it('lists the event an official page announces with no one approving it', async () => {
    alerts = `<entry><title>Gift City Marathon Festival announced</title>
      <link href="https://giftgujarat.in/marathon"/></entry>`;
    await readNews({
      ...deps(),
      readEvent: async (page) =>
        page.headline.includes('Marathon')
          ? {
              title: 'Gift City Marathon Festival',
              startsOn: '2027-03-07',
              endsOn: '2027-03-07',
              venue: null,
              organiser: null,
              website: null,
            }
          : null,
    });
    const [event] = await getDb()
      .db.select()
      .from(t.events)
      .where(eq(t.events.title, 'Gift City Marathon Festival'));
    expect(event?.publishStatus).toBe('published');
    await getDb().db.delete(t.events).where(eq(t.events.id, event!.id));
  });

  it('holds a paper’s story from GIFT City’s list and lists its coming event once', async () => {
    const db = getDb().db;
    const named = () =>
      db.select().from(t.events).where(eq(t.events.title, 'Riverfront Music Night'));
    await db.delete(t.events).where(eq(t.events.title, 'Riverfront Music Night'));
    await writeSetting('news:giftcity_events', []);
    await readNews(deps());
    const story = (await newsForReview()).items.find((i) => i.title === 'New bus routes open');
    expect(story?.status).toBe('draft');
    expect((await named()).map((e) => [e.startsOn, e.publishStatus, e.sourceName])).toEqual([
      ['2027-01-20', 'published', 'GIFT City'],
    ]);
    // Removed by a person, it stays removed.
    await db.delete(t.events).where(eq(t.events.title, 'Riverfront Music Night'));
    await readNews(deps());
    expect(await named()).toEqual([]);
  });
});
