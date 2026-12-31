/**
 * Articles from topic to public page on a real database, with a stand-in model and source.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { draftTopic, proposeTopics, runArticles, type ArticleDeps } from '../articles/draft';
import {
  allArticles,
  listPublishedArticles,
  publishedArticle,
  updateArticle,
  writtenAbout,
} from './articles';
import { getDb } from './client';
import { insertNews } from './news';
import * as t from './schema';
import { writeSetting } from './settings';

vi.mock('server-only', () => ({}));

const deps = (over: Partial<ArticleDeps> = {}): ArticleDeps => ({
  now: () => new Date('2026-12-31T06:00:00Z'),
  write: async (material) => ({
    written: {
      title: material.split('\n')[0]!,
      summary: 'A summary.',
      body: 'Some words about it.',
    },
  }),
  read: async () => ({ text: 'The document says a thing. '.repeat(60), title: 'Doc' }),
  figures: async () => null,
  ...over,
});

const announce = (slug: string, title: string) =>
  insertNews({
    source: 'ifsca',
    part: 'rules',
    url: `https://ifsca.gov.in/${slug}`,
    urlKey: `ifsca.gov.in/${slug}`,
    title,
    publisher: 'IFSCA · Press Release',
    publishedOn: '2026-12-30',
    readOn: '2026-12-31',
    status: 'published',
  });

describe.skipIf(!process.env.DATABASE_URL)('articles, end to end', () => {
  beforeAll(async () => {
    const db = getDb().db;
    await db.delete(t.articles);
    await db.delete(t.newsItems);
    await writeSetting('articles:skipped', []);
    await announce('one', 'New office space announced for the first time');
    await announce('two', 'Metro transport link announced for the city');
    await announce('three', 'University campus approval announced this week');
    await announce('funds', 'Circular on fund managers and their filings');
  });

  it('writes one draft a run, never published, and stops at two waiting', async () => {
    expect((await runArticles(deps())).summary).toMatch(/^Drafted/);
    expect((await runArticles(deps())).summary).toMatch(/^Drafted/);
    expect((await runArticles(deps())).summary).toContain('already wait');
    const drafts = await allArticles();
    expect(drafts.map((a) => [a.status, a.aiDrafted])).toEqual([
      ['draft', true],
      ['draft', true],
    ]);
    expect(drafts[0]!.material).toContain('The document says a thing.');
    expect(await listPublishedArticles()).toEqual([]);
  });

  it('never writes about the same thing twice, and passes over what is empty', async () => {
    const [topic, ...rest] = (await proposeTopics(deps())).filter((t) => t.auto);
    expect(rest).toEqual([]);
    expect((await writtenAbout()).includes(topic!.key)).toBe(false);
    const drafted = await draftTopic(topic!, deps({ read: async () => null }));
    expect(drafted).toEqual({ skipped: 'too little text to write from' });
    // The funds circular is still there to be asked for, and never drafted by itself.
    expect((await proposeTopics(deps())).map((t) => t.auto)).toEqual([false]);
  });

  it('shows an article once published, under its own address', async () => {
    const [draft] = await allArticles();
    await updateArticle(draft!.id, {
      status: 'published',
      publishedOn: '2026-12-31',
      updatedOn: '2026-12-31',
    });
    const [card] = await listPublishedArticles();
    expect(card).toMatchObject({ slug: draft!.slug, publishedOn: '2026-12-31' });
    const full = await publishedArticle(draft!.slug);
    expect(full?.sources[0]?.publisher).toBe('IFSCA · Press Release');
    expect(full).not.toHaveProperty('material');
  });
});
