/** Sponsored banners and their daily totals. Callers check the admin before writing. */
import { and, desc, eq, gte, lte, sql, sum } from 'drizzle-orm';
import { todayInIndia } from '@/lib/dates';
import type { AdPlace, Advert } from '../types';
import { getDb } from './client';
import * as t from './schema';

const db = () => getDb().db;

export type AdRow = typeof t.ads.$inferSelect;
export type AdValues = Omit<typeof t.ads.$inferInsert, 'id' | 'seq' | 'createdAt' | 'updatedAt'>;

const running = (today: string) =>
  and(eq(t.ads.active, true), lte(t.ads.startsOn, today), gte(t.ads.endsOn, today));

/** One banner for a place, by turns: a different reader may get a different one. */
export async function advertFor(place: AdPlace): Promise<Advert | null> {
  const [row] = await db()
    .select()
    .from(t.ads)
    .where(and(running(todayInIndia()), sql`${t.ads.places} ? ${place}`))
    .orderBy(sql`random()`)
    .limit(1);
  if (!row) return null;
  const { id, advertiser, caption, url, alt, image } = row;
  return { id, advertiser, caption, url, alt, image };
}

export async function listAds() {
  const rows = await db()
    .select({
      ad: t.ads,
      views: sum(t.adCounts.views),
      taps: sum(t.adCounts.taps),
    })
    .from(t.ads)
    .leftJoin(t.adCounts, eq(t.adCounts.adId, t.ads.id))
    .groupBy(t.ads.id)
    .orderBy(desc(t.ads.seq));
  return rows.map((r) => ({ ...r.ad, views: Number(r.views ?? 0), taps: Number(r.taps ?? 0) }));
}

export async function getAd(id: string): Promise<AdRow | null> {
  const [row] = await db().select().from(t.ads).where(eq(t.ads.id, id));
  return row ?? null;
}

export async function saveAd(id: string | null, values: AdValues): Promise<void> {
  if (id) {
    await db()
      .update(t.ads)
      .set({ ...values, updatedAt: new Date() })
      .where(eq(t.ads.id, id));
  } else await db().insert(t.ads).values(values);
}

export async function deleteAd(id: string): Promise<void> {
  await db().delete(t.ads).where(eq(t.ads.id, id));
}

/** Adds one to today's total, for a banner that is showing today. */
export async function countAd(id: string, kind: 'view' | 'tap'): Promise<void> {
  const today = todayInIndia();
  const [shown] = await db()
    .select({ id: t.ads.id })
    .from(t.ads)
    .where(and(eq(t.ads.id, id), running(today)));
  if (!shown) return;
  const column = kind === 'view' ? 'views' : 'taps';
  await db()
    .insert(t.adCounts)
    .values({ adId: id, day: today, [column]: 1 })
    .onConflictDoUpdate({
      target: [t.adCounts.adId, t.adCounts.day],
      set: { [column]: sql`${t.adCounts[column]} + 1` },
    });
}
