/** Keeps what was read from a brochure, and copies the ticked parts into the project. */
import 'server-only';
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import type { SourceCover } from '@/data/types';
import { InputError } from '@/lib/admin-input';
import { statedFloor } from '@/lib/floors';
import {
  DEFAULT_MODEL,
  readBrochure,
  readFloors,
  type FloorReading,
  type ReadFloor,
  type Reading,
} from '@/lib/ai/brochure-reading';
import { readBrochureHomes } from '@/lib/ai/homes/run';
import { RULEBOOK_VERSION } from '@/lib/ai/homes/rulebook';
import { outranked, sameUnit } from '@/lib/units/match';
import { homeName, HOMES, planFor, unnamed } from '@/lib/units/names';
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

const readingHomes = new Set<string>();

/** Whether this project's homes are being read now. */
export const homesBeingRead = (projectId: string) => readingHomes.has(projectId);

/**
 * Reads the homes of a project's brochure with the detailed reader (`lib/ai/homes`) and keeps them
 * with what was read before. Paid, several minutes.
 */
export async function readHomesIntoSuggestion(projectId: string, mediaId: string) {
  const found = await getBrochure(mediaId);
  if (!found || found.media.projectId !== projectId) throw new InputError('No such brochure.');
  readingHomes.add(projectId);
  try {
    const read = await readBrochureHomes(found.bytes);
    const before = await latestReading(projectId);
    const others = (before?.units ?? []).filter((u) => !HOMES.includes(u.unitKind));
    const homes = read.units.length
      ? read.units
      : (before?.units ?? []).filter((u) => HOMES.includes(u.unitKind));
    const data = {
      ...(before ?? EMPTY_READING),
      model: before?.model ?? DEFAULT_MODEL,
      units: [...homes, ...others],
      doubts: [...read.doubts, ...(before?.doubts ?? [])].slice(0, 20),
      cost: read.cost,
      balconies: true,
      homes: RULEBOOK_VERSION,
    };
    await getDb().db.insert(t.sourceRecords).values({ projectId, source: 'brochure', data });
    return read;
  } finally {
    readingHomes.delete(projectId);
  }
}

/** The same, left running after the admin's page has been answered. */
export async function startHomeReading(projectId: string, mediaId: string) {
  const project = (await getProject(projectId))?.project;
  if (!project || project.projectType === 'commercial' || readingHomes.has(projectId)) return;
  readingHomes.add(projectId);
  void readHomesIntoSuggestion(projectId, mediaId).catch((cause: Error) => {
    readingHomes.delete(projectId);
    console.error('homes not read', cause.message);
  });
}

/** What a reading holds when only its homes were read. */
const EMPTY_READING: Reading = {
  projectName: '',
  reraNumbers: [],
  overview: '',
  highlights: [],
  amenities: [],
  specifications: [],
  facts: {},
  units: [],
  floors: [],
  doubts: [],
  cost: null,
};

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
    // `balconies`: read since homes' balcony sizes and duplexes were asked for.
    .values({ projectId, source: 'brochure', data: { ...reading, model, balconies: true } });
  return reading;
}

/**
 * Projects with homes still unnamed and a brochure the detailed home reader has not read. With
 * `again`, also those it has.
 */
export async function brochuresWithoutPlans(again = false) {
  const { db } = getDb();
  const [files, done, homes] = await Promise.all([
    db
      .select({
        projectId: t.projects.id,
        name: t.projects.name,
        mediaId: t.media.id,
        url: t.media.url,
      })
      .from(t.media)
      .innerJoin(t.projects, eq(t.projects.id, t.media.projectId))
      .where(eq(t.media.kind, 'brochure'))
      .orderBy(asc(t.projects.name), asc(t.media.sort)),
    db
      .select({ projectId: t.sourceRecords.projectId })
      .from(t.sourceRecords)
      .where(sql`jsonb_exists(${t.sourceRecords.data}, 'homes')`),
    db
      .select({ projectId: t.configurations.projectId, label: t.configurations.label })
      .from(t.configurations),
  ]);
  const read = new Set(done.map((r) => r.projectId));
  const wanting = new Set(homes.filter((h) => unnamed(h.label)).map((h) => h.projectId));
  const first = new Map(
    files
      .filter((f) => wanting.has(f.projectId) && (again || !read.has(f.projectId)))
      .filter((f) => /^\/private\/[\w-]+\.pdf$/.test(f.url ?? ''))
      .reverse()
      .map((f) => [f.projectId, f]),
  );
  return [...first.values()].reverse();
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

/**
 * The carpet ranges a brochure's area table gives for a kind of home ("1 BHK: 406 to 430"), from
 * any of the project's readings: the home reader copies each home's own plan and keeps no such table.
 */
export async function carpetRanges(projectId: string): Promise<Reading['units']> {
  if (!/^[0-9a-f-]{36}$/i.test(projectId)) return [];
  const rows = await getDb()
    .db.select({ data: t.sourceRecords.data })
    .from(t.sourceRecords)
    .where(
      and(
        eq(t.sourceRecords.projectId, projectId),
        eq(t.sourceRecords.source, 'brochure'),
        sql`jsonb_exists(${t.sourceRecords.data}, 'units')`,
      ),
    )
    .orderBy(desc(t.sourceRecords.createdAt));
  const ranges = new Map<string, Reading['units'][number]>();
  for (const row of rows) {
    for (const unit of (row.data as Reading).units ?? []) {
      if (!HOMES.includes(unit.unitKind) || unit.areaBasis !== 'carpet' || !unit.areaMaxSqft) {
        continue;
      }
      const key = `${unit.label}|${unit.areaSqft}|${unit.areaMaxSqft}`;
      if (!ranges.has(key)) ranges.set(key, unit);
    }
  }
  return [...ranges.values()];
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
  let sized = false;
  let named = false;
  for (const [i, unit] of reading.units.entries()) {
    if (!picks.units.includes(i)) continue;
    if (outranked(found.configurations, unit)) continue;
    const at = sameUnit(listed, unit);
    if (at >= 0) {
      const [held] = listed.splice(at, 1);
      const byRera = unnamed(held!.label) || /^(Office|Shop)$/.test(held!.label);
      const label = !byRera
        ? held!.label
        : unnamed(held!.label)
          ? (homeName(unit) ?? held!.label)
          : unit.label;
      named ||= label !== held!.label || (held!.bedrooms === null && unit.bedrooms !== null);
      sized ||= held!.superBuiltUpAreaSqft === null && unit.superBuiltUpSqft !== null;
      // The row's own numbers are the database's: writing `seq` back is refused.
      const { id: heldId, seq, projectId: owner, ...values } = held!;
      void seq;
      void owner;
      await saveConfiguration(projectId, heldId, {
        ...values,
        label,
        bedrooms: held!.bedrooms ?? unit.bedrooms,
        superBuiltUpAreaSqft: held!.superBuiltUpAreaSqft ?? unit.superBuiltUpSqft,
      });
      continue;
    }
    // The same home on a plan that counts its area differently is not a second unit type.
    if (listed.some((type) => unnamed(type.label) && planFor(type, [unit]))) continue;
    sized = true;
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
  // One plan is often several filed sizes: the rest are named from the plans ticked.
  const plans = reading.units.filter((_, i) => picks.units.includes(i));
  for (const type of (await getProject(projectId))!.configurations) {
    if (!unnamed(type.label)) continue;
    const match = planFor(type, plans);
    if (!match || match.doubtful) continue;
    const { id, seq, projectId: owner, ...values } = type;
    void seq;
    void owner;
    await saveConfiguration(projectId, id, {
      ...values,
      label: match.name,
      bedrooms: type.bedrooms ?? match.plan.bedrooms,
    });
    named = true;
  }

  // The brochure is credited only for what was taken from it.
  const covers: SourceCover[] = [
    ...(named ||
    (picks.overview && reading.overview) ||
    (picks.highlights && reading.highlights.length) ||
    (picks.specifications && reading.specifications.length) ||
    (picks.amenities && reading.amenities.length) ||
    (picks.facts && Object.keys(reading.facts).length)
      ? (['details'] as const)
      : []),
    ...(sized ? (['sizes'] as const) : []),
  ];
  if (covers.length) await recordSource(projectId, 'brochure', covers);
}
