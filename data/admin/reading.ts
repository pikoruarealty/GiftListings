/** Keeps what was read from a brochure, and copies the ticked parts into the project. */
import 'server-only';
import { desc, eq } from 'drizzle-orm';
import { InputError } from '@/lib/admin-input';
import { readBrochure, type Reading } from '@/lib/ai/brochure-reading';
import { outranked, sameUnit } from '@/lib/units/match';
import { getDb } from '../db/client';
import { recordSource } from '../db/project-parts';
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

export async function latestReading(
  projectId: string,
): Promise<(Reading & { model: string }) | null> {
  if (!/^[0-9a-f-]{36}$/i.test(projectId)) return null;
  const [row] = await getDb()
    .db.select()
    .from(t.sourceRecords)
    .where(eq(t.sourceRecords.projectId, projectId))
    .orderBy(desc(t.sourceRecords.createdAt))
    .limit(1);
  return (row?.data as (Reading & { model: string }) | undefined) ?? null;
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
