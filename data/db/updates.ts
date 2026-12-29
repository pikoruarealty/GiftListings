/** Project updates and the last GujRERA reading, as stored. Callers check who is asking. */
import { and, desc, eq, inArray, ne, sql } from 'drizzle-orm';
import type {
  ConstructionReading,
  ProjectUpdate,
  UpdateData,
  UpdateKind,
  UpdatePhoto,
} from '../types';
import { getDb } from './client';
import * as t from './schema';

const db = () => getDb().db;

export type UpdateStatus = (typeof t.updateStatus.enumValues)[number];

export interface StoredUpdate extends ProjectUpdate {
  status: UpdateStatus;
  registrationNo: string | null;
}

const toUpdate = (r: typeof t.projectUpdates.$inferSelect): StoredUpdate => ({
  id: r.id,
  projectId: r.projectId,
  registrationNo: r.registrationNo,
  data: r.data,
  photos: r.photos,
  asOf: r.asOf,
  status: r.status,
  publishedAt: r.publishedAt?.toISOString() ?? null,
});

const kindIs = (kind: UpdateKind) => sql`${t.projectUpdates.data}->>'kind' = ${kind}`;

export async function lastReading(registrationNo: string) {
  const [row] = await db()
    .select()
    .from(t.reraProgress)
    .where(eq(t.reraProgress.registrationNo, registrationNo));
  return row ?? null;
}

/** Every registration's last progress reading. */
export async function allReadings() {
  return db().select().from(t.reraProgress);
}

export async function saveReading(
  registrationNo: string,
  values: { externalId: string; reading: ConstructionReading; photoUids: string[] },
) {
  const row = { ...values, checkedAt: new Date() };
  await db()
    .insert(t.reraProgress)
    .values({ registrationNo, ...row })
    .onConflictDoUpdate({ target: t.reraProgress.registrationNo, set: row });
}

/** The project's updates, newest first. */
export async function updatesOf(projectId: string, status?: UpdateStatus): Promise<StoredUpdate[]> {
  const rows = await db()
    .select()
    .from(t.projectUpdates)
    .where(
      and(
        eq(t.projectUpdates.projectId, projectId),
        status ? eq(t.projectUpdates.status, status) : undefined,
      ),
    )
    .orderBy(desc(t.projectUpdates.publishedAt), desc(t.projectUpdates.seq));
  return rows.map(toUpdate);
}

export async function getUpdate(id: string): Promise<StoredUpdate | null> {
  const [row] = await db().select().from(t.projectUpdates).where(eq(t.projectUpdates.id, id));
  return row ? toUpdate(row) : null;
}

export interface NewUpdate {
  projectId: string;
  registrationNo?: string | null;
  data: UpdateData;
  photos?: UpdatePhoto[];
  asOf: string;
}

/**
 * Adds a draft. A draft of the same kind for the same registration that nobody has published yet
 * is replaced, so the queue holds the latest word once; the caller carries its photos over.
 */
export async function saveDraft(update: NewUpdate): Promise<string> {
  const same = and(
    eq(t.projectUpdates.projectId, update.projectId),
    eq(t.projectUpdates.status, 'draft'),
    kindIs(update.data.kind),
    update.registrationNo
      ? eq(t.projectUpdates.registrationNo, update.registrationNo)
      : sql`${t.projectUpdates.registrationNo} is null`,
  );
  return db().transaction(async (tx) => {
    // Each note is its own.
    if (update.data.kind !== 'note') await tx.delete(t.projectUpdates).where(same);
    const [row] = await tx
      .insert(t.projectUpdates)
      .values({ ...update, photos: update.photos ?? [] })
      .returning({ id: t.projectUpdates.id });
    return row!.id;
  });
}

/** Publishes a draft with the photos kept. False when there is no such draft. */
export async function publishDraft(id: string, photos: UpdatePhoto[]): Promise<boolean> {
  const done = await db()
    .update(t.projectUpdates)
    .set({ status: 'published', publishedAt: new Date(), photos })
    .where(and(eq(t.projectUpdates.id, id), eq(t.projectUpdates.status, 'draft')))
    .returning({ id: t.projectUpdates.id });
  return done.length > 0;
}

/**
 * Takes an update off the site and out of what is sent. It is kept as dismissed, so its pictures
 * are not offered again.
 */
export async function dismissUpdate(id: string): Promise<boolean> {
  const done = await db()
    .update(t.projectUpdates)
    .set({ status: 'dismissed', publishedAt: null })
    .where(eq(t.projectUpdates.id, id))
    .returning({ id: t.projectUpdates.id });
  return done.length > 0;
}

/** Hashes of pictures already in an update of this registration, whatever became of it. */
export async function seenPictures(projectId: string, registrationNo: string) {
  const rows = await db()
    .select({ photos: t.projectUpdates.photos })
    .from(t.projectUpdates)
    .where(
      and(
        eq(t.projectUpdates.projectId, projectId),
        eq(t.projectUpdates.registrationNo, registrationNo),
      ),
    );
  return new Set(rows.flatMap((r) => r.photos.map((p) => p.hash)));
}

export interface UpdateRow extends StoredUpdate {
  project: string;
  slug: string;
  followers: number;
}

/** Everything for staff: drafts first, then the newest published. */
export async function listAllUpdates(limit = 200): Promise<UpdateRow[]> {
  const rows = await db()
    .select({
      update: t.projectUpdates,
      project: t.projects.name,
      slug: t.projects.slug,
      followers: sql<number>`(select count(*)::int from ${t.follows} f
        where f.project_id = ${t.projects.id} and f.confirmed_at is not null
          and f.stopped_at is null)`,
    })
    .from(t.projectUpdates)
    .innerJoin(t.projects, eq(t.projectUpdates.projectId, t.projects.id))
    .where(ne(t.projectUpdates.status, 'dismissed'))
    .orderBy(
      sql`${t.projectUpdates.status} = 'draft' desc`,
      desc(t.projectUpdates.createdAt),
      desc(t.projectUpdates.seq),
    )
    .limit(limit);
  return rows.map((r) => ({
    ...toUpdate(r.update),
    project: r.project,
    slug: r.slug,
    followers: r.followers,
  }));
}

/** Published projects with their registrations: what can be checked and followed. */
export async function publishedRegistrations(projectIds?: string[]) {
  return db()
    .select({
      projectId: t.projects.id,
      name: t.projects.name,
      registrationNo: t.reraRegistrations.registrationNo,
    })
    .from(t.projects)
    .leftJoin(t.reraRegistrations, eq(t.reraRegistrations.projectId, t.projects.id))
    .where(
      and(
        eq(t.projects.publishStatus, 'published'),
        projectIds ? inArray(t.projects.id, projectIds) : undefined,
      ),
    )
    .orderBy(t.projects.name);
}
