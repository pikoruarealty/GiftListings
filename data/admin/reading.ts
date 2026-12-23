/** Keeps what was read from a brochure, and copies the ticked parts into the project. */
import 'server-only';
import { desc, eq } from 'drizzle-orm';
import { InputError } from '@/lib/admin-input';
import { readBrochure, type Reading } from '@/lib/ai/brochure-reading';
import { getDb } from '../db/client';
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
  const { reading, model } = await readBrochure(found.bytes);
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

  // Added beside what is there: an admin removes any that repeat.
  for (const [i, unit] of reading.units.entries()) {
    if (!picks.units.includes(i)) continue;
    await saveConfiguration(projectId, null, {
      label: unit.label,
      unitKind: unit.unitKind,
      bedrooms: unit.bedrooms,
      carpetAreaSqft: unit.carpetSqft,
      superBuiltUpAreaSqft: unit.superBuiltUpSqft,
      offerModes: found.project.reraExemption === 'lease_only' ? ['lease'] : ['buy'],
      sort: found.configurations.length + i + 1,
    });
  }
}
