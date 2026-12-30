/** Keeps what was read from a brochure, and copies the ticked parts into the project. */
import 'server-only';
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { InputError } from '@/lib/admin-input';
import { statedFloor } from '@/lib/floors';
import {
  readBrochure,
  readFloors,
  type FloorReading,
  type ReadFloor,
  type Reading,
} from '@/lib/ai/brochure-reading';
import { outranked, sameUnit } from '@/lib/units/match';
import { getDb } from '../db/client';
import { copyFloors, recordSource } from '../db/project-parts';
import * as t from '../db/schema';
import { getBrochure } from './brochure';
import {
  getProject,
  listAmenities,
  saveConfiguration,
  setAmenities,
  updateProject,
} from './projects';

export async function readIntoSuggestion(projectId: string, mediaId: string) {
  const found = await getBrochure(mediaId);
  if (!found || found.media.projectId !== projectId) throw new InputError('No such brochure.');
  const project = (await getProject(projectId))!.project;
  const { reading, model } = await readBrochure(
    found.bytes,
    project.projectType,
    process.env,
    (await listAmenities()).map((a) => a.name),
  );
  await getDb()
    .db.insert(t.sourceRecords)
    .values({ projectId, source: 'brochure', data: { ...reading, model } });
}

/** The newest reading of a project's brochure that holds `part`. */
async function newest(projectId: string, part: 'units' | 'floors') {
  if (!/^[0-9a-f-]{36}$/i.test(projectId)) return null;
  const [row] = await getDb()
    .db.select()
    .from(t.sourceRecords)
    .where(
      and(
        eq(t.sourceRecords.projectId, projectId),
        sql`jsonb_exists(${t.sourceRecords.data}, ${part})`,
      ),
    )
    .orderBy(desc(t.sourceRecords.createdAt))
    .limit(1);
  return row ?? null;
}

export async function latestReading(
  projectId: string,
): Promise<(Reading & { model: string }) | null> {
  const row = await newest(projectId, 'units');
  return (row?.data as (Reading & { model: string }) | undefined) ?? null;
}

// ---------------------------------------------------------------- floors

export type StoredFloors = Pick<FloorReading, 'doubts'> & {
  floors: ReadFloor[];
  model: string;
  /** A person has been through them. */
  reviewed?: boolean;
};

/** What the newest reading says is on each floor, from a whole reading or one of floors alone. */
export async function latestFloors(projectId: string): Promise<StoredFloors | null> {
  const row = await newest(projectId, 'floors');
  return (row?.data as StoredFloors | undefined) ?? null;
}

/**
 * Commercial and mixed projects with a brochure that nothing has read floors from. With `again`,
 * also those whose readings found none.
 */
export async function brochuresWithoutFloors(again = false) {
  const { db } = getDb();
  const [files, done] = await Promise.all([
    db
      .select({
        projectId: t.projects.id,
        name: t.projects.name,
        mediaId: t.media.id,
        url: t.media.url,
      })
      .from(t.media)
      .innerJoin(t.projects, eq(t.media.projectId, t.projects.id))
      .where(
        and(eq(t.media.kind, 'brochure'), inArray(t.projects.projectType, ['commercial', 'mixed'])),
      )
      .orderBy(asc(t.projects.name), asc(t.media.sort)),
    db
      .select({ projectId: t.sourceRecords.projectId })
      .from(t.sourceRecords)
      .where(
        and(
          sql`jsonb_exists(${t.sourceRecords.data}, 'floors')`,
          again ? sql`jsonb_array_length(${t.sourceRecords.data} -> 'floors') > 0` : undefined,
        ),
      ),
  ]);
  const read = new Set(done.map((r) => r.projectId));
  const first = new Map(
    files
      .filter((f) => !read.has(f.projectId) && /^\/private\/[\w-]+\.pdf$/.test(f.url ?? ''))
      .reverse()
      .map((f) => [f.projectId, f]),
  );
  return [...first.values()].reverse();
}

/** Reads floors alone and keeps them as a suggestion. Nothing in the listing changes. */
export async function readFloorsIntoSuggestion(projectId: string, mediaId: string) {
  const found = await getBrochure(mediaId);
  if (!found || found.media.projectId !== projectId) throw new InputError('No such brochure.');
  const project = (await getProject(projectId))!.project;
  const { reading, model } = await readFloors(found.bytes, project.projectType);
  await getDb()
    .db.insert(t.sourceRecords)
    .values({ projectId, source: 'brochure', data: { ...reading, model } });
  return reading;
}

export async function copyReadFloors(projectId: string, picked: number[]): Promise<number> {
  const row = await newest(projectId, 'floors');
  if (!row) throw new InputError('No floors have been read for this project.');
  const data = row.data as StoredFloors;
  const copied = await copyFloors(
    projectId,
    data.floors.filter((_, i) => picked.includes(i)).map(statedFloor),
    data.floors.flatMap((f) => [f.floorFrom, f.floorTo]),
  );
  await getDb()
    .db.update(t.sourceRecords)
    .set({ data: { ...data, reviewed: true } })
    .where(eq(t.sourceRecords.id, row.id));
  if (copied) await recordSource(projectId, 'brochure', ['sizes']);
  return copied;
}

export interface Picks {
  overview: boolean;
  highlights: boolean;
  specifications: boolean;
  amenities: boolean;
  facts: boolean;
  /** Positions in the reading's unit list. */
  units: number[];
}

export async function applyReading(projectId: string, picks: Picks) {
  const [reading, found] = await Promise.all([latestReading(projectId), getProject(projectId)]);
  if (!reading || !found) throw new InputError('Nothing has been read for this project.');

  await updateProject(projectId, {
    ...(picks.overview && reading.overview ? { overview: reading.overview } : {}),
    ...(picks.highlights ? { highlights: reading.highlights } : {}),
    ...(picks.specifications ? { specifications: reading.specifications } : {}),
    // What was typed by hand stays unless the reading states the same fact.
    ...(picks.facts ? { facts: { ...found.project.facts, ...reading.facts } } : {}),
  });

  if (picks.amenities) {
    const catalogue = await listAmenities();
    const known = (name: string) =>
      catalogue.find((a) => a.name.toLowerCase() === name.toLowerCase());
    const ids = new Set(found.amenities.flatMap((a) => (a.amenityId ? [a.amenityId] : [])));
    const custom = new Set(found.amenities.flatMap((a) => (a.customLabel ? [a.customLabel] : [])));
    for (const name of reading.amenities) {
      const match = known(name);
      if (match) ids.add(match.id);
      else custom.add(name);
    }
    await setAmenities(projectId, [...ids], [...custom]);
  }

  // A unit already listed (GujRERA lists homes by size, with no bedrooms) is filled in, not repeated.
  const listed = [...found.configurations];
  for (const [i, unit] of reading.units.entries()) {
    if (!picks.units.includes(i)) continue;
    if (outranked(found.configurations, unit)) continue;
    const at = sameUnit(listed, unit);
    if (at >= 0) {
      const [held] = listed.splice(at, 1);
      const byRera = / sq ft home$|^(Office|Shop)$/.test(held!.label);
      // The row's own numbers are the database's: writing `seq` back is refused.
      const { id: heldId, seq, projectId: owner, ...values } = held!;
      void seq;
      void owner;
      await saveConfiguration(projectId, heldId, {
        ...values,
        label: byRera ? unit.label : held!.label,
        bedrooms: held!.bedrooms ?? unit.bedrooms,
        superBuiltUpAreaSqft: held!.superBuiltUpAreaSqft ?? unit.superBuiltUpSqft,
      });
      continue;
    }
    await saveConfiguration(projectId, null, {
      label: unit.label,
      unitKind: unit.unitKind,
      bedrooms: unit.bedrooms,
      carpetAreaSqft: unit.areaSqft,
      carpetAreaMaxSqft: unit.areaMaxSqft,
      areaBasis: unit.areaBasis,
      superBuiltUpAreaSqft: unit.superBuiltUpSqft,
      offerModes: found.project.reraExemption === 'lease_only' ? ['lease'] : ['buy'],
      sort: listed.length + i + 1,
    });
  }
  await recordSource(
    projectId,
    'brochure',
    picks.units.length ? ['details', 'sizes'] : ['details'],
  );
}
