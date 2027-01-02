/** News items and the event drafts read from them. Callers check the admin before writing. */
import { and, asc, desc, eq, gte, inArray, isNull, ne, sql } from 'drizzle-orm';
import { InputError } from '@/lib/admin-input';
import { isOfficial } from '@/lib/news/trust';
import { bannedWord } from '@/lib/rules/wording';
import type { NewsItem } from '../types';
import type { NewsPart } from '@/lib/news/types';
import { getDb } from './client';
import { publishEvent } from './events';
import * as t from './schema';

const db = () => getDb().db;

export type NewsRow = typeof t.newsItems.$inferSelect;
export type NewsValues = Omit<
  typeof t.newsItems.$inferInsert,
  'id' | 'seq' | 'createdAt' | 'updatedAt'
>;

/** When the story is from: the source's day, else the day we read it. */
const dated = sql`coalesce(${t.newsItems.publishedOn}, ${t.newsItems.readOn})`;

export async function listShownNews(
  part: NewsPart,
  since: string,
  limit: number,
): Promise<NewsItem[]> {
  const n = t.newsItems;
  return db()
    .select({
      id: n.id,
      part: n.part,
      source: n.source,
      url: n.url,
      title: n.title,
      summary: n.summary,
      publisher: n.publisher,
      publishedOn: n.publishedOn,
      readOn: n.readOn,
    })
    .from(n)
    .where(and(eq(n.status, 'published'), eq(n.part, part), gte(dated, since)))
    .orderBy(desc(dated), desc(n.seq))
    .limit(limit);
}

export async function hasShownNews(since: string): Promise<boolean> {
  const rows = await db()
    .select({ id: t.newsItems.id })
    .from(t.newsItems)
    .where(and(eq(t.newsItems.status, 'published'), gte(dated, since)))
    .limit(1);
  return rows.length > 0;
}

/** What has been read before, dismissed items too: the job adds nothing twice. */
export const knownNews = () =>
  db()
    .select({
      id: t.newsItems.id,
      source: t.newsItems.source,
      externalId: t.newsItems.externalId,
      urlKey: t.newsItems.urlKey,
      title: t.newsItems.title,
      status: t.newsItems.status,
      publishedOn: t.newsItems.publishedOn,
      readOn: t.newsItems.readOn,
      url: t.newsItems.url,
      via: t.newsItems.via,
    })
    .from(t.newsItems)
    .orderBy(asc(t.newsItems.seq));

export async function insertNews(values: NewsValues): Promise<string | null> {
  const [row] = await db()
    .insert(t.newsItems)
    .values(values)
    .onConflictDoNothing({ target: t.newsItems.urlKey })
    .returning({ id: t.newsItems.id });
  return row?.id ?? null;
}

export async function updateNews(id: string, values: Partial<NewsValues>): Promise<void> {
  await db()
    .update(t.newsItems)
    .set({ ...values, updatedAt: new Date() })
    .where(eq(t.newsItems.id, id));
}

/** Read since `since` and not yet looked at for an event. */
export const newsToCheck = (since: string, limit: number) =>
  db()
    .select()
    .from(t.newsItems)
    .where(
      and(
        isNull(t.newsItems.eventCheckedAt),
        ne(t.newsItems.status, 'archived'),
        gte(t.newsItems.readOn, since),
      ),
    )
    .orderBy(desc(t.newsItems.seq))
    .limit(limit);

export const eventChecked = (ids: string[]) =>
  ids.length
    ? db()
        .update(t.newsItems)
        .set({ eventCheckedAt: new Date() })
        .where(inArray(t.newsItems.id, ids))
    : Promise.resolve();

const draftEventsOf = (newsId: string) =>
  db()
    .select({ id: t.events.id })
    .from(t.events)
    .where(and(eq(t.events.newsId, newsId), eq(t.events.publishStatus, 'draft')));

/** Puts a repeat aside, and hands the events read from it to the one that is kept. */
export async function foldNews(id: string, into: string): Promise<void> {
  await db().update(t.events).set({ newsId: into }).where(eq(t.events.newsId, id));
  await updateNews(id, { status: 'archived' });
}

/** One approval puts the news on the site, and the event read from it. */
export async function publishNews(id: string): Promise<void> {
  const [item] = await db().select().from(t.newsItems).where(eq(t.newsItems.id, id));
  if (!item) throw new InputError('That item is gone.');
  // An official circular may name a tax: that is what it is about.
  const word = isOfficial(item.url) ? null : bannedWord(item.title, item.summary);
  if (word) throw new InputError(`It says "${word}", which the site never publishes.`);
  await updateNews(id, { status: 'published' });
  for (const event of await draftEventsOf(id)) await publishEvent(event.id);
}

/** Takes an item off the site, or out of the queue. It is kept so it is not read in again. */
export async function dismissNews(id: string): Promise<void> {
  await updateNews(id, { status: 'archived' });
  for (const event of await draftEventsOf(id)) {
    await db().delete(t.events).where(eq(t.events.id, event.id));
  }
}

/** The admin's screen: everything read, whatever became of it, and the event drafts beside it. */
export async function newsForReview() {
  const n = t.newsItems;
  const [items, drafts] = await Promise.all([
    db().select().from(n).orderBy(desc(dated), desc(n.seq)).limit(1000),
    db().select().from(t.events).where(eq(t.events.publishStatus, 'draft')),
  ]);
  return { items, drafts: drafts.filter((e) => e.newsId) };
}
