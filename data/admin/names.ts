/** Naming homes known only by size, from the plans of the project's brochure. */
import 'server-only';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { bedsIn, HOMES, planFor, unnamed, type MatchedOn } from '@/lib/units/names';
import { getDb } from '../db/client';
import { recordSource } from '../db/project-parts';
import * as t from '../db/schema';
import { getProject, saveConfiguration } from './projects';
import { latestReading } from './reading';

export interface NameSuggestion {
  id: string;
  carpetSqft: number;
  balconySqft: number | null;
  name: string;
  bedrooms: number | null;
  on: MatchedOn;
  doubtful: boolean;
  plan: { label: string; areaSqft: number; balconySqft: number | null; page: number | null };
}

/** What the brochure says each unnamed home is; homes it cannot place are not listed. */
export async function nameSuggestions(projectId: string): Promise<NameSuggestion[]> {
  const [found, reading] = await Promise.all([getProject(projectId), latestReading(projectId)]);
  if (!found || !reading) return [];
  return found.configurations.flatMap((type) => {
    if (!unnamed(type.label)) return [];
    const match = planFor(type, reading.units);
    if (!match) return [];
    const { plan } = match;
    return [
      {
        id: type.id,
        carpetSqft: type.carpetAreaSqft,
        balconySqft: type.reraArea?.balconyMaxSqft ?? null,
        name: match.name,
        bedrooms: plan.bedrooms,
        on: match.on,
        doubtful: match.doubtful,
        plan: {
          label: plan.label,
          areaSqft: plan.areaSqft,
          balconySqft: plan.balconySqft ?? null,
          page: plan.page,
        },
      },
    ];
  });
}

/** Names the homes picked; `ids` left out takes every match that needs no second look. */
export async function nameHomes(projectId: string, ids?: string[]): Promise<number> {
  const found = await getProject(projectId);
  if (!found) return 0;
  const picked = (await nameSuggestions(projectId)).filter((s) =>
    ids ? ids.includes(s.id) : !s.doubtful,
  );
  for (const suggestion of picked) {
    const held = found.configurations.find((c) => c.id === suggestion.id)!;
    // The row's own numbers are the database's: writing `seq` back is refused.
    const { id, seq, projectId: owner, ...values } = held;
    void seq;
    void owner;
    await saveConfiguration(projectId, id, {
      ...values,
      label: suggestion.name,
      bedrooms: held.bedrooms ?? suggestion.bedrooms,
    });
  }
  if (picked.length) await recordSource(projectId, 'brochure', ['details']);
  return picked.length;
}

export interface UnstatedHome {
  id: string;
  carpetSqft: number;
  carpetMaxSqft: number | null;
  balconySqft: number | null;
  units: number | null;
  /** The filed flat numbers of this size, to find it on the developer's floor plan. */
  flats: string[];
}

/** Homes whose configuration nothing has said yet. */
export async function unstatedHomes(projectId: string): Promise<UnstatedHome[]> {
  const found = await getProject(projectId);
  const homes = (found?.configurations ?? []).filter(
    (c) => HOMES.includes(c.unitKind) && c.bedrooms === null && unnamed(c.label),
  );
  if (!homes.length) return [];
  const filed = await getDb()
    .db.select({ number: t.reraUnits.number, carpetSqft: t.reraUnits.carpetSqft })
    .from(t.reraUnits)
    .innerJoin(
      t.reraRegistrations,
      eq(t.reraRegistrations.registrationNo, t.reraUnits.registrationNo),
    )
    .where(and(eq(t.reraRegistrations.projectId, projectId), inArray(t.reraUnits.unitKind, HOMES)))
    .orderBy(asc(t.reraUnits.seq));
  return homes.map((c) => ({
    id: c.id,
    carpetSqft: c.carpetAreaSqft,
    carpetMaxSqft: c.carpetAreaMaxSqft,
    balconySqft: c.reraArea?.balconyMaxSqft ?? null,
    units: c.unitsTotal,
    flats: filed
      .filter(
        (u) =>
          u.carpetSqft >= c.carpetAreaSqft &&
          u.carpetSqft <= (c.carpetAreaMaxSqft ?? c.carpetAreaSqft),
      )
      .map((u) => u.number)
      // Lowest floors first: they are the ones easiest to find on a plan.
      .sort((a, b) => a.localeCompare(b, 'en', { numeric: true })),
  }));
}

/** Stores what a person says each home is. */
export async function setHomes(
  projectId: string,
  picks: { id: string; name: string }[],
): Promise<number> {
  const found = await getProject(projectId);
  let set = 0;
  for (const pick of picks) {
    const held = found?.configurations.find((c) => c.id === pick.id);
    if (!held || !HOMES.includes(held.unitKind)) continue;
    // The row's own numbers are the database's: writing `seq` back is refused.
    const { id, seq, projectId: owner, ...values } = held;
    void seq;
    void owner;
    await saveConfiguration(projectId, id, {
      ...values,
      label: pick.name,
      bedrooms: bedsIn(pick.name),
    });
    set++;
  }
  return set;
}
