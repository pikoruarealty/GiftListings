/** Events as the admin reads and writes them, drafts included. Callers check the admin first. */
import { desc, eq } from 'drizzle-orm';
import { getDb } from './client';
import { omit } from './live';
import * as t from './schema';

const db = () => getDb().db;

export type EventValues = Omit<
  typeof t.events.$inferInsert,
  'id' | 'seq' | 'createdAt' | 'updatedAt'
>;

export const listEvents = () => db().select().from(t.events).orderBy(desc(t.events.startsOn));

/**
 * A draft that changes an event already listed (`changesId`) is copied over that event when it is
 * published, so the site never shows the two beside each other.
 */
export async function saveEvent(id: string | null, values: EventValues) {
  if (!id) {
    await db().insert(t.events).values(values);
    return;
  }
  const [row] = await db().select().from(t.events).where(eq(t.events.id, id));
  const into = values.publishStatus === 'published' ? row?.changesId : null;
  const changes = { ...values, updatedAt: new Date() };
  if (into) {
    const [kept] = await db()
      .update(t.events)
      .set({ ...changes, changesId: null })
      .where(eq(t.events.id, into))
      .returning({ id: t.events.id });
    if (kept) {
      await deleteEvent(id);
      return;
    }
  }
  await db().update(t.events).set(changes).where(eq(t.events.id, id));
}

export async function publishEvent(id: string) {
  const [row] = await db().select().from(t.events).where(eq(t.events.id, id));
  if (!row) return;
  await saveEvent(id, {
    ...omit(row, 'id', 'seq', 'createdAt', 'updatedAt'),
    publishStatus: 'published',
  });
}

export async function deleteEvent(id: string) {
  await db().delete(t.events).where(eq(t.events.id, id));
}
