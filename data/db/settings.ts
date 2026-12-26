/** Site-wide settings. Callers check the admin before writing. */
import { eq } from 'drizzle-orm';
import { getDb } from './client';
import * as t from './schema';

export async function readSetting(key: string): Promise<unknown> {
  const [row] = await getDb().db.select().from(t.siteSettings).where(eq(t.siteSettings.key, key));
  return row?.value ?? null;
}

export async function writeSetting(key: string, value: unknown): Promise<void> {
  const now = new Date();
  await getDb()
    .db.insert(t.siteSettings)
    .values({ key, value, updatedAt: now })
    .onConflictDoUpdate({ target: t.siteSettings.key, set: { value, updatedAt: now } });
}
