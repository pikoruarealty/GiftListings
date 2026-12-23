import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

const shared = globalThis as { giftSql?: ReturnType<typeof postgres> };

/**
 * One pool per process (and across dev reloads). The Drizzle object is made fresh each time: it
 * remembers each table's column names, so one kept across a schema change breaks every query.
 */
export function getDb(url = process.env.DATABASE_URL) {
  if (!url) throw new Error('DATABASE_URL is not set.');
  const sql = (shared.giftSql ??= postgres(url, { max: 5 }));
  return { sql, db: drizzle(sql, { casing: 'snake_case' }) };
}
