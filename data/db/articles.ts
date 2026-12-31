/** Articles. Callers check the admin before writing. */
import { and, desc, eq, inArray, ne } from 'drizzle-orm';
import type { OfficialItem } from '@/lib/articles/topics';
import type { Article, ArticleCard } from '../types';
import { getDb } from './client';
import * as t from './schema';

const db = () => getDb().db;

export type ArticleRow = typeof t.articles.$inferSelect;
export type ArticleValues = Omit<
  typeof t.articles.$inferInsert,
  'id' | 'seq' | 'createdAt' | 'updatedAt'
>;

const card = (row: ArticleRow): ArticleCard => ({
  id: row.id,
  slug: row.slug,
  title: row.title,
  summary: row.summary,
  image: row.image,
  publishedOn: row.publishedOn!,
  updatedOn: row.updatedOn ?? row.publishedOn!,
});

const published = () => eq(t.articles.status, 'published');

export async function listPublishedArticles(): Promise<ArticleCard[]> {
  const rows = await db()
    .select()
    .from(t.articles)
    .where(published())
    .orderBy(desc(t.articles.publishedOn), desc(t.articles.seq));
  return rows.map(card);
}

export async function publishedArticle(slug: string): Promise<Article | null> {
  const [row] = await db()
    .select()
    .from(t.articles)
    .where(and(published(), eq(t.articles.slug, slug)));
  return row
    ? { ...card(row), body: row.body, sources: row.sources, aiDrafted: row.aiDrafted }
    : null;
}

export const allArticles = () =>
  db()
    .select()
    .from(t.articles)
    .where(ne(t.articles.status, 'archived'))
    .orderBy(desc(t.articles.seq));

export async function getArticle(id: string): Promise<ArticleRow | null> {
  const [row] = await db().select().from(t.articles).where(eq(t.articles.id, id));
  return row ?? null;
}

/** Inserts under `values.slug`, or that with a number where another has it. */
export async function insertArticle(values: ArticleValues): Promise<string> {
  for (let n = 1; n < 50; n += 1) {
    const slug = n === 1 ? values.slug : `${values.slug}-${n}`;
    const [row] = await db()
      .insert(t.articles)
      .values({ ...values, slug })
      .onConflictDoNothing({ target: t.articles.slug })
      .returning({ id: t.articles.id });
    if (row) return row.id;
  }
  throw new Error('no free address for the article');
}

export async function updateArticle(id: string, values: Partial<ArticleValues>): Promise<void> {
  await db()
    .update(t.articles)
    .set({ ...values, updatedAt: new Date() })
    .where(eq(t.articles.id, id));
}

export async function slugTaken(slug: string, butFor: string): Promise<boolean> {
  const rows = await db()
    .select({ id: t.articles.id })
    .from(t.articles)
    .where(and(eq(t.articles.slug, slug), ne(t.articles.id, butFor)));
  return rows.length > 0;
}

/** Everything ever written about, dismissed drafts too. */
export async function writtenAbout(): Promise<string[]> {
  const rows = await db().select({ keys: t.articles.materialKeys }).from(t.articles);
  return rows.flatMap((r) => r.keys);
}

/** Official announcements on the site, to write about. */
export const officialItems = (): Promise<OfficialItem[]> =>
  db()
    .select({
      id: t.newsItems.id,
      title: t.newsItems.title,
      url: t.newsItems.url,
      publisher: t.newsItems.publisher,
      publishedOn: t.newsItems.publishedOn,
      readOn: t.newsItems.readOn,
    })
    .from(t.newsItems)
    .where(
      and(eq(t.newsItems.status, 'published'), inArray(t.newsItems.source, ['ifsca', 'pib'])),
    );
