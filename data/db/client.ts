import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

function connect(url: string) {
  const sql = postgres(url, { max: 5 });
  return { sql, db: drizzle(sql, { casing: 'snake_case' }) };
}

const shared = globalThis as { giftDb?: ReturnType<typeof connect> };

/** One pool per process (and across dev reloads). */
export function getDb(url = process.env.DATABASE_URL) {
  if (!url) throw new Error('DATABASE_URL is not set.');
  shared.giftDb ??= connect(url);
  return shared.giftDb;
}
