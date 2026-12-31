/**
 * News from end to end on a real database, with stand-in sources: government headlines go live,
 * a paper's waits, its event is drafted, and one approval puts both on the site.
 */
import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { IFSCA_PAGE, PIB_FEED } from '@/lib/news/sources';
import { FEEDS_KEY, readNews, type NewsDeps } from '../news/read';
import { getDb } from './client';
import { publishEvent, saveEvent } from './events';
import { omit } from './live';
import { dismissNews, listShownNews, newsForReview, publishNews } from './news';
import * as t from './schema';
import { writeSetting } from './settings';

vi.mock('server-only', () => ({}));

const FEED = 'https://www.google.com/alerts/feeds/1/2';

const entry = (slug: string, title: string) => `<entry><title>${title}</title>
  <link href="https://paper.example/${slug}"/><published>2026-12-30T00:00:00Z</published></entry>`;

const summit = entry('summit', 'Global Fintech Summit comes to GIFT City');
let alerts = summit + entry('gst', 'GIFT City units get GST relief') + entry('other', 'Pune news');
let day = '10 February 2027';

const deps = (): NewsDeps => ({
  env: { NODE_ENV: 'test' },
  now: () => new Date('2026-12-31T06:00:00Z'),
  fetchText: async (url) => {
    if (url === IFSCA_PAGE) {
      return `<tr><td data-label="Date">29/12/2026</td><td data-label="Type">Circular</td>
        <td><a href="https://ifsca.gov.in/Legal/Index?MId=1">Circular on fund managers</a></td></tr>`;
    }
    if (url === PIB_FEED) {
      return `<item><title>Ministry reviews GIFT City work</title>
        <link>https://pib.gov.in/PressReleaseIframePage.aspx?PRID=9</link></item>`;
    }
    if (url === FEED) return `<feed>${alerts}</feed>`;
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

const listed = () =>
  getDb().db.select().from(t.events).where(eq(t.events.title, 'Global Fintech Summit'));

describe.skipIf(!process.env.DATABASE_URL)('news, end to end', () => {
  beforeAll(async () => {
    const db = getDb().db;
    await db.delete(t.events).where(eq(t.events.title, 'Global Fintech Summit'));
    await db.delete(t.newsItems);
    await writeSetting(FEEDS_KEY, [FEED]);
  });

  it('shows government headlines at once and holds the rest for a person', async () => {
    const report = await readNews(deps());
    expect(report.sources.map((s) => [s.source, s.ok])).toEqual([
      ['ifsca', true],
      ['pib', true],
      ['propshort', null],
      ['google', true],
    ]);
    expect(report.events).toBe(1);

    const rules = await listShownNews('rules', '2026-10-01', 10);
    expect(rules.map((r) => [r.title, r.publishedOn])).toEqual([
      ['Ministry reviews GIFT City work', '2026-12-30'],
      ['Circular on fund managers', '2026-12-29'],
    ]);
    expect(await listShownNews('news', '2026-10-01', 10)).toEqual([]);
    const { waiting } = await newsForReview();
    expect(waiting.map((w) => w.title).sort()).toEqual([
      'GIFT City units get GST relief',
      'Global Fintech Summit comes to GIFT City',
    ]);
  });

  it('adds nothing twice', async () => {
    const report = await readNews(deps());
    expect(report.sources.reduce((n, s) => n + s.added, 0)).toBe(0);
    expect(report.events).toBe(0);
  });

  it('puts the news and its event on the site with one approval', async () => {
    const { waiting } = await newsForReview();
    const item = waiting.find((w) => w.title.includes('Summit'))!;
    expect((await listed()).map((e) => e.publishStatus)).toEqual(['draft']);
    await publishNews(item.id);
    expect((await listShownNews('news', '2026-10-01', 10)).map((n) => n.id)).toEqual([item.id]);
    expect((await listed()).map((e) => e.publishStatus)).toEqual(['published']);
  });

  it('refuses a headline with a word the site never publishes', async () => {
    const { waiting } = await newsForReview();
    const banned = waiting.find((w) => w.title.includes('GST'))!;
    await expect(publishNews(banned.id)).rejects.toThrow('never publishes');
    await dismissNews(banned.id);
    expect((await readNews(deps())).sources.reduce((n, s) => n + s.added, 0)).toBe(0);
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
});
