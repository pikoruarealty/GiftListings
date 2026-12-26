/** Events as the admin reads and writes them, drafts included. Callers check the admin first. */
import { desc, eq } from 'drizzle-orm';
import { getDb } from './client';
import * as t from './schema';

const db = () => getDb().db;

export type EventValues = Omit<
  typeof t.events.$inferInsert,
  'id' | 'seq' | 'createdAt' | 'updatedAt'
>;

export const listEvents = () => db().select().from(t.events).orderBy(desc(t.events.startsOn));

export async function saveEvent(id: string | null, values: EventValues) {
  if (id) {
    await db()
      .update(t.events)
      .set({ ...values, updatedAt: new Date() })
      .where(eq(t.events.id, id));
  } else {
    await db().insert(t.events).values(values);
  }
}

export async function deleteEvent(id: string) {
  await db().delete(t.events).where(eq(t.events.id, id));
}
