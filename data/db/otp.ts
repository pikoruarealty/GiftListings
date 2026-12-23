/** One-time codes in the database: only a keyed hash of each code is stored. */
import { and, count, eq, gt, lt, sql } from 'drizzle-orm';
import type { ChallengeStore } from '../otp/service';
import { getDb } from './client';
import * as t from './schema';

const DAY_MS = 24 * 60 * 60_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function createDbChallengeStore(url?: string): ChallengeStore {
  const table = t.otpChallenges;
  return {
    async countSince(phoneE164, since) {
      const [row] = await getDb(url)
        .db.select({ total: count() })
        .from(table)
        .where(and(eq(table.phoneE164, phoneE164), gt(table.createdAt, new Date(since))));
      return row?.total ?? 0;
    },
    async create(challenge) {
      const { db } = getDb(url);
      // Old codes are of no use to anyone, and the daily limit looks back one day.
      await db.delete(table).where(lt(table.createdAt, new Date(challenge.createdAt - 2 * DAY_MS)));
      const [row] = await db
        .insert(table)
        .values({
          ...challenge,
          expiresAt: new Date(challenge.expiresAt),
          createdAt: new Date(challenge.createdAt),
        })
        .returning({ id: table.id });
      return row!.id;
    },
    async attempt(id) {
      if (!UUID.test(id)) return null;
      const [row] = await getDb(url)
        .db.update(table)
        .set({ attempts: sql`${table.attempts} + 1` })
        .where(eq(table.id, id))
        .returning();
      return row
        ? {
            ...row,
            expiresAt: row.expiresAt.getTime(),
            createdAt: row.createdAt.getTime(),
            usedAt: row.usedAt?.getTime() ?? null,
          }
        : null;
    },
    async markUsed(id) {
      await getDb(url).db.update(table).set({ usedAt: new Date() }).where(eq(table.id, id));
    },
  };
}
