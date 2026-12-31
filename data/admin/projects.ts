/**
 * What the admin reads and writes. Unlike the site's catalogue this sees drafts. Server only,
 * and every caller has already passed `requireAdmin`.
 */
import 'server-only';
import { and, asc, desc, eq, inArray, like, sql } from 'drizzle-orm';
import { checklistOf } from '@/lib/admin-checklist';
import { InputError, slugify } from '@/lib/admin-input';
import { GIFT_METRO } from '@/lib/config/gift-city';
import { todayInIndia } from '@/lib/dates';
import { nearestLandmark, toKm, walkToMetroMetres } from '@/lib/geo/walking';
import { isProjectInMode } from '@/lib/rules/mode';
import { publishProblems, type ReraFacts } from '@/lib/rules/publish';
import { asHome } from '@/lib/units/names';
import { changedParts, dropLive, keepLive, liveCopies, readWorking } from '../db/live';
import { removeUpload } from '@/lib/uploads';
import { draftPublishedChanges } from '../updates/changes';
import { updatesOf } from '../db/updates';
import { getDb } from '../db/client';
import { deletePlan, listFeaturedSlots, listParts } from '../db/project-parts';
import { reraAreaFromStored } from '../db/rera-area';
import * as t from '../db/schema';

const db = () => getDb().db;

export type ProjectInsert = typeof t.projects.$inferInsert;
export type ConfigurationInsert = typeof t.configurations.$inferInsert;
export type MediaInsert = typeof t.media.$inferInsert;

export async function listProjects() {
  return db()
    .select({
      id: t.projects.id,
      name: t.projects.name,
      slug: t.projects.slug,
      status: t.projects.publishStatus,
      type: t.projects.projectType,
      developer: t.developers.name,
      updatedAt: t.projects.updatedAt,
    })
    .from(t.projects)
    .innerJoin(t.developers, eq(t.projects.developerId, t.developers.id))
    .orderBy(desc(t.projects.updatedAt));
}

/** Every project with what it still lacks, for the admin's list and checklist. */
export async function listForReview() {
  const [projects, units, media, readings, amenities, rera] = await Promise.all([
    db()
      .select({ project: t.projects, developer: t.developers.name, blockNo: t.blocks.blockNo })
      .from(t.projects)
      .innerJoin(t.developers, eq(t.projects.developerId, t.developers.id))
      .innerJoin(t.blocks, eq(t.projects.blockId, t.blocks.id))
      .orderBy(asc(t.projects.name)),
    db().select().from(t.configurations),
    db().select({ projectId: t.media.projectId, kind: t.media.kind }).from(t.media),
    // Whole readings only: floors read alone are not a description of the project.
    db()
      .select({ projectId: t.sourceRecords.projectId })
      .from(t.sourceRecords)
      .where(sql`jsonb_exists(${t.sourceRecords.data}, 'units')`),
    db().select({ projectId: t.projectAmenities.projectId }).from(t.projectAmenities),
    db().select({ projectId: t.reraRegistrations.projectId }).from(t.reraRegistrations),
  ]);
  const of = <T extends { projectId: string | null }>(rows: T[], id: string) =>
    rows.filter((r) => r.projectId === id);
  const pending = await pendingChanges(
    projects.filter((r) => r.project.publishStatus === 'published').map((r) => r.project.id),
  );

  return projects.map(({ project: p, developer, blockNo }) => {
    const held = of(units, p.id);
    const files = of(media, p.id);
    const attached = files.some((m) => m.kind === 'brochure');
    const read = of(readings, p.id).length > 0;
    const items = checklistOf({
      overview: p.overview,
      registrations: of(rera, p.id).length,
      exemption: p.reraExemption,
      stage: p.stage,
      offers: held.map((c) => c.offerModes),
      units: held.map((c) => ({
        unitKind: c.unitKind,
        bedrooms: c.bedrooms,
        priced: c.priceMinInr != null || c.rentMinInr != null,
      })),
      photos: files.filter((m) => m.kind === 'photo').length,
      brochure: attached || read,
      amenities: of(amenities, p.id).length,
      onMap: p.lat != null && p.lng != null,
      details: Object.keys(p.facts).length,
    });
    return {
      id: p.id,
      name: p.name,
      developer,
      blockNo,
      type: p.projectType,
      status: p.publishStatus,
      /** Parts changed since it was last published. */
      pending: pending.get(p.id) ?? [],
      updatedAt: p.updatedAt,
      /** 'review' when a reading is waiting to be copied in. */
      brochure: attached ? ('attached' as const) : read ? ('review' as const) : ('none' as const),
      items,
    };
  });
}

export async function getProject(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [row] = await db()
    .select()
    .from(t.projects)
    .innerJoin(t.blocks, eq(t.projects.blockId, t.blocks.id))
    .where(eq(t.projects.id, id));
  if (!row) return null;
  const [configurations, rera, chosen, media, nearby, floorGroups] = await Promise.all([
    db()
      .select()
      .from(t.configurations)
      .where(eq(t.configurations.projectId, id))
      .orderBy(asc(t.configurations.sort), asc(t.configurations.seq)),
    db()
      .select()
      .from(t.reraRegistrations)
      .where(eq(t.reraRegistrations.projectId, id))
      .orderBy(asc(t.reraRegistrations.seq)),
    db().select().from(t.projectAmenities).where(eq(t.projectAmenities.projectId, id)),
    db()
      .select()
      .from(t.media)
      .where(eq(t.media.projectId, id))
      .orderBy(asc(t.media.sort), asc(t.media.seq)),
    db().select().from(t.nearbyPlaces).where(eq(t.nearbyPlaces.projectId, id)),
    db()
      .select()
      .from(t.floorGroups)
      .where(eq(t.floorGroups.projectId, id))
      .orderBy(asc(t.floorGroups.sort)),
  ]);
  return {
    project: row.project,
    block: row.block,
    configurations,
    rera,
    amenities: chosen,
    media,
    nearby,
    floorGroups,
  };
}

export type AdminProject = NonNullable<Awaited<ReturnType<typeof getProject>>>;

/** FAQs, towers and payment plans, for their own tabs. */
export const getParts = (projectId: string) => listParts(projectId);
export type { ProjectParts } from '../db/project-parts';

export const listDevelopers = () =>
  db().select().from(t.developers).orderBy(asc(t.developers.name));

export const listAmenities = () => db().select().from(t.amenities).orderBy(asc(t.amenities.name));

/** `name`, or `name-2`, `name-3` when taken. */
async function freeSlug(table: typeof t.projects | typeof t.developers, name: string) {
  const base = slugify(name);
  const taken = new Set(
    (
      await db()
        .select({ slug: table.slug })
        .from(table)
        .where(like(table.slug, `${base}%`))
    ).map((r) => r.slug),
  );
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

/**
 * The block with this number, made if it is new. A GIFT City block's zone is its tens digit
 * (41 is in Zone 4), and blocks 10-29 are SEZ, 30 and up DTA (GIFTCL master plan).
 */
export async function ensureBlock(blockNo: number): Promise<string> {
  if (!Number.isInteger(blockNo) || blockNo < 10 || blockNo > 99) {
    throw new InputError('The block number is two digits, such as 41.');
  }
  const [found] = await db().select().from(t.blocks).where(eq(t.blocks.blockNo, blockNo));
  if (found) return found.id;
  const zoneNo = Math.floor(blockNo / 10);
  await db()
    .insert(t.zones)
    .values({ zoneNo, name: `Zone ${zoneNo}` })
    .onConflictDoNothing();
  const [zone] = await db().select().from(t.zones).where(eq(t.zones.zoneNo, zoneNo));
  const [block] = await db()
    .insert(t.blocks)
    .values({
      zoneId: zone!.id,
      blockNo,
      name: `Block ${blockNo}, Zone ${zoneNo}`,
      landUse: 'mixed',
      defaultRegZone: blockNo >= 30 ? 'dta' : 'sez',
    })
    .returning({ id: t.blocks.id });
  return block!.id;
}

export async function createProject(
  input: Omit<ProjectInsert, 'id' | 'slug' | 'blockId'> & { blockNo: number },
): Promise<string> {
  const { blockNo, ...values } = input;
  const blockId = await ensureBlock(blockNo);
  const slug = await freeSlug(t.projects, values.name);
  const [row] = await db()
    .insert(t.projects)
    .values({ ...values, blockId, slug, publishStatus: 'draft' })
    .returning({ id: t.projects.id });
  return row!.id;
}

const touch = (id: string) =>
  db().update(t.projects).set({ updatedAt: new Date() }).where(eq(t.projects.id, id));

const reraFacts = (found: AdminProject): ReraFacts => ({
  registrations: found.rera.length,
  exemption: found.project.reraExemption,
  stage: found.project.stage,
  offers: found.configurations.map((c) => c.offerModes),
});

/**
 * For each published project among these: the parts that differ from the version on the site.
 * An empty list means the site is up to date.
 */
export async function pendingChanges(ids: string[]): Promise<Map<string, string[]>> {
  const live = await liveCopies(ids);
  const working = await readWorking([...live.keys()]);
  return new Map(
    [...live].map(([id, copy]) => [id, changedParts(copy, working.get(id)!)] as const),
  );
}

/** Removes those of these files that neither the draft nor the version on the site still uses. */
export async function removeUnused(projectId: string, urls: (string | null)[]) {
  const kept = await db()
    .select({ url: t.media.url })
    .from(t.media)
    .where(eq(t.media.projectId, projectId));
  const live = (await liveCopies([projectId])).get(projectId);
  const used = new Set([...kept, ...(live?.media ?? [])].map((m) => m.url));
  for (const url of urls) if (!used.has(url)) await removeUpload(url);
}

export async function updateProject(id: string, patch: Partial<ProjectInsert>) {
  await db()
    .update(t.projects)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(t.projects.id, id));
}

export async function saveConfiguration(
  projectId: string,
  configurationId: string | null,
  given: Omit<ConfigurationInsert, 'id' | 'projectId'>,
) {
  // However it was filled in, a home is named by its configuration.
  const values = asHome(given);
  // From the stored unit list, where the sizes are the filed ones.
  const filed = () =>
    values.areaBasis === 'not_stated'
      ? Promise.resolve(null)
      : reraAreaFromStored(projectId, values);
  if (configurationId) {
    const [was] = await db()
      .select()
      .from(t.configurations)
      .where(eq(t.configurations.id, configurationId));
    // The balcony and terrace area was filed for the units these figures stood for.
    const moved =
      was &&
      (was.unitKind !== values.unitKind ||
        was.carpetAreaSqft !== values.carpetAreaSqft ||
        was.carpetAreaMaxSqft !== (values.carpetAreaMaxSqft ?? null) ||
        values.areaBasis === 'not_stated');
    await db()
      .update(t.configurations)
      .set(moved || !was?.reraArea ? { ...values, reraArea: await filed() } : values)
      .where(
        and(eq(t.configurations.id, configurationId), eq(t.configurations.projectId, projectId)),
      );
  } else {
    await db()
      .insert(t.configurations)
      .values({ ...values, reraArea: values.reraArea ?? (await filed()), projectId });
  }
  await touch(projectId);
}

export async function deleteConfiguration(projectId: string, configurationId: string) {
  await db()
    .update(t.media)
    .set({ configurationId: null })
    .where(and(eq(t.media.configurationId, configurationId), eq(t.media.projectId, projectId)));
  await db()
    .delete(t.configurations)
    .where(
      and(eq(t.configurations.id, configurationId), eq(t.configurations.projectId, projectId)),
    );
  await touch(projectId);
}

export async function setAmenities(projectId: string, amenityIds: string[], custom: string[]) {
  await db().transaction(async (tx) => {
    await tx.delete(t.projectAmenities).where(eq(t.projectAmenities.projectId, projectId));
    const known = amenityIds.length
      ? await tx
          .select({ id: t.amenities.id })
          .from(t.amenities)
          .where(inArray(t.amenities.id, amenityIds))
      : [];
    const rows = [
      ...known.map((a) => ({ projectId, amenityId: a.id, customLabel: null })),
      ...custom.map((label) => ({ projectId, amenityId: null, customLabel: label.slice(0, 80) })),
    ];
    if (rows.length) await tx.insert(t.projectAmenities).values(rows);
  });
  await touch(projectId);
}

export async function addRera(values: typeof t.reraRegistrations.$inferInsert) {
  const inserted = await db()
    .insert(t.reraRegistrations)
    .values(values)
    .onConflictDoNothing()
    .returning({ id: t.reraRegistrations.id });
  if (!inserted.length) throw new InputError('That registration number is already on a project.');
  await touch(values.projectId);
}

export async function deleteRera(projectId: string, reraId: string) {
  await db()
    .delete(t.reraRegistrations)
    .where(and(eq(t.reraRegistrations.id, reraId), eq(t.reraRegistrations.projectId, projectId)));
  await touch(projectId);
}

export async function addMedia(values: MediaInsert) {
  const [row] = await db().insert(t.media).values(values).returning({ id: t.media.id });
  if (values.kind === 'floor_plan' && values.configurationId) {
    await db()
      .update(t.configurations)
      .set({ floorPlanMediaId: row!.id })
      .where(eq(t.configurations.id, values.configurationId));
  }
  await touch(values.projectId);
  return row!.id;
}

export async function updateMedia(
  projectId: string,
  mediaId: string,
  values: { title: string; sort: number; isArtistImpression: boolean; category?: string | null },
) {
  await db()
    .update(t.media)
    .set({ ...values, altText: values.title })
    .where(and(eq(t.media.id, mediaId), eq(t.media.projectId, projectId)));
  await touch(projectId);
}

export async function deleteMedia(projectId: string, mediaId: string) {
  const mine = and(eq(t.media.id, mediaId), eq(t.media.projectId, projectId));
  const [row] = await db().select().from(t.media).where(mine);
  if (!row) return;
  await db()
    .update(t.configurations)
    .set({ floorPlanMediaId: null })
    .where(eq(t.configurations.floorPlanMediaId, mediaId));
  await db()
    .update(t.floorGroups)
    .set({ floorPlanMediaId: null })
    .where(eq(t.floorGroups.floorPlanMediaId, mediaId));
  await db().delete(t.media).where(mine);
  // The version on the site may still show it: the file goes when that is replaced.
  await removeUnused(projectId, [row.url]);
  await touch(projectId);
}

/** The walking distance to the metro, measured again for these coordinates. */
/** Walking distances for a project on the map: to the metro, and to the nearest landmark. */
export async function setDistances(projectId: string, lat: number, lng: number) {
  const metres = await walkToMetroMetres(lat, lng);
  const landmark = await nearestLandmark({ lat, lng });
  const rows = [
    metres == null ? null : { ...GIFT_METRO, category: 'metro' as const, metres },
    landmark ? { ...landmark, category: 'landmark' as const } : null,
  ];
  for (const row of rows) {
    // Keep the old figure if the router cannot answer.
    if (!row) continue;
    await db()
      .delete(t.nearbyPlaces)
      .where(
        and(eq(t.nearbyPlaces.projectId, projectId), eq(t.nearbyPlaces.category, row.category)),
      );
    await db()
      .insert(t.nearbyPlaces)
      .values({
        projectId,
        name: row.name,
        category: row.category,
        distanceKm: toKm(row.metres),
        lat: row.lat,
        lng: row.lng,
        distanceSource: 'openstreetmap',
        measuredOn: todayInIndia(),
      });
  }
}

export async function setPublished(id: string, published: boolean) {
  if (published) {
    const found = await getProject(id);
    if (!found) throw new InputError('No such project.');
    const problems = publishProblems({
      ...reraFacts(found),
      overview: found.project.overview,
    });
    if (problems.length) throw new InputError(`Before publishing: ${problems.join('; ')}.`);
  }
  const previous = (await liveCopies([id])).get(id);
  const before = previous?.media.map((m) => m.url) ?? [];
  await updateProject(id, { publishStatus: published ? 'published' : 'draft' });
  if (published) await keepLive(id);
  else await dropLive(id);
  // What changed for followers waits in "Updates" for a person to publish it.
  const current = published && previous ? (await liveCopies([id])).get(id) : undefined;
  if (previous && current) await draftPublishedChanges(id, previous, current);
  await removeUnused(id, before);
}

export async function deleteDraft(id: string) {
  const found = await getProject(id);
  if (!found) return;
  if (found.project.publishStatus === 'published') {
    throw new InputError('Unpublish the project before deleting it.');
  }
  // Plans are linked, not owned, so they do not go with the project by themselves.
  for (const plan of (await listParts(id)).plans) await deletePlan(id, plan.id);
  const sitePhotos = (await updatesOf(id)).flatMap((u) => u.photos);
  await db().delete(t.projects).where(eq(t.projects.id, id));
  for (const photo of sitePhotos) await removeUpload(photo.url);
  for (const m of found.media) await removeUpload(m.url);
}

export async function saveDeveloper(
  id: string | null,
  values: { name: string; about: string | null; website: string | null },
): Promise<string> {
  if (id) {
    await db().update(t.developers).set(values).where(eq(t.developers.id, id));
    return id;
  }
  const [row] = await db()
    .insert(t.developers)
    .values({ ...values, slug: await freeSlug(t.developers, values.name) })
    .returning({ id: t.developers.id });
  return row!.id;
}

/**
 * For the "Home page" screen: per side, the featured projects in order and the published ones
 * that could be added.
 */
export async function getFeaturedLists() {
  const [projects, slots] = await Promise.all([listProjects(), listFeaturedSlots()]);
  const side = (mode: 'residential' | 'commercial') => {
    const eligible = projects.filter(
      (p) => p.status === 'published' && isProjectInMode(p.type, mode),
    );
    const featured = slots
      .filter((s) => s.segment === mode || s.segment === 'both')
      .flatMap((s) => eligible.find((p) => p.id === s.projectId) ?? []);
    const named = (p: (typeof projects)[number]) => ({
      id: p.id,
      name: p.name,
      developer: p.developer,
    });
    return {
      featured: featured.map(named),
      others: eligible
        .filter((p) => !featured.includes(p))
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(named),
    };
  };
  return { residential: side('residential'), commercial: side('commercial') };
}
