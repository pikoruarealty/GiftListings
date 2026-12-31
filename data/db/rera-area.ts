/** Writes the RERA areas a GujRERA reading gives onto what was already saved from it. */
import 'server-only';
import { and, between, eq, inArray } from 'drizzle-orm';
import { kindOf } from '@/lib/rera/draft';
import { reraAreaOf, reraKey, sqftOf, unitsOfFloors, unitsOfType } from '@/lib/rera/rera-area';
import type { ListedUnit } from '@/lib/rera/unit-list';
import { HOMES } from '@/lib/units/names';
import type { ProjectType, ReraArea, UnitKind } from '../types';
import { getDb } from './client';
import * as t from './schema';

const db = () => getDb().db;
const same = (a: ReraArea | null, b: ReraArea | null) => reraKey(a) === reraKey(b);

/**
 * Unit types and floor rows whose carpet figures are GujRERA's get its balcony and terrace area
 * beside them. Carpet and every other figure stay as they are. A published project shows it once
 * its changes are published.
 */
export async function saveReraAreas(projectId: string, units: ListedUnit[]) {
  const saved = { types: 0, floors: 0 };
  const [project] = await db()
    .select({ type: t.projects.projectType })
    .from(t.projects)
    .where(eq(t.projects.id, projectId));
  if (!project || !units.length) return saved;
  const projectType: ProjectType = project.type;

  const types = await db()
    .select()
    .from(t.configurations)
    .where(eq(t.configurations.projectId, projectId));
  for (const type of types) {
    if (type.areaBasis !== 'carpet') continue;
    const held = unitsOfType(type, units, projectType);
    const reraArea = held && reraAreaOf(held);
    if (!held || same(type.reraArea, reraArea)) continue;
    await db().update(t.configurations).set({ reraArea }).where(eq(t.configurations.id, type.id));
    saved.types += 1;
  }

  const floors = await db()
    .select()
    .from(t.floorGroups)
    .where(eq(t.floorGroups.projectId, projectId));
  for (const row of floors) {
    const held = unitsOfFloors(row, units, projectType);
    const reraArea = held && reraAreaOf(held);
    if (!held || same(row.reraArea, reraArea)) continue;
    await db().update(t.floorGroups).set({ reraArea }).where(eq(t.floorGroups.id, row.id));
    saved.floors += 1;
  }

  if (saved.types || saved.floors) {
    await db()
      .update(t.projects)
      .set({ updatedAt: new Date() })
      .where(eq(t.projects.id, projectId));
  }
  return saved;
}

/**
 * The same figure onto a registration's stored unit list, which the site shows at once. A unit is
 * matched by block, number and carpet size; counts, figures and dates are not touched.
 */
export async function saveUnitBalconies(
  registrationNo: string,
  projectType: ProjectType,
  units: ListedUnit[],
) {
  const held = await db()
    .select()
    .from(t.reraUnits)
    .where(eq(t.reraUnits.registrationNo, registrationNo));
  const filed = new Map(units.map((u) => [`${u.block}|${u.number}`, u]));
  const changes = new Map<number, string[]>();
  for (const unit of held) {
    const found = filed.get(`${unit.block}|${unit.number}`);
    if (!found || found.balconySqm == null) continue;
    if (sqftOf(found.carpetSqm) !== unit.carpetSqft) continue;
    if (kindOf(found.usage, projectType) !== unit.unitKind) continue;
    const balcony = sqftOf(found.balconySqm);
    if (unit.balconySqft === balcony) continue;
    changes.set(balcony, [...(changes.get(balcony) ?? []), unit.id]);
  }
  let saved = 0;
  for (const [balconySqft, ids] of changes) {
    await db()
      .update(t.reraUnits)
      .set({ balconySqft })
      .where(and(eq(t.reraUnits.registrationNo, registrationNo), inArray(t.reraUnits.id, ids)));
    saved += ids.length;
  }
  return saved;
}

/**
 * The RERA area of a unit type from the units already stored for its project, or null. The type's
 * carpet sizes must be the filed ones; homes and penthouses are filed alike.
 */
export async function reraAreaFromStored(
  projectId: string,
  type: { unitKind: UnitKind; carpetAreaSqft: number; carpetAreaMaxSqft?: number | null },
): Promise<ReraArea | null> {
  const kinds: UnitKind[] = HOMES.includes(type.unitKind) ? HOMES : [type.unitKind];
  const [min, max] = [type.carpetAreaSqft, type.carpetAreaMaxSqft ?? type.carpetAreaSqft];
  const units = await db()
    .select({ carpet: t.reraUnits.carpetSqft, balcony: t.reraUnits.balconySqft })
    .from(t.reraUnits)
    .innerJoin(
      t.reraRegistrations,
      eq(t.reraRegistrations.registrationNo, t.reraUnits.registrationNo),
    )
    .where(
      and(
        eq(t.reraRegistrations.projectId, projectId),
        inArray(t.reraUnits.unitKind, kinds),
        between(t.reraUnits.carpetSqft, min, max),
      ),
    );
  const sizes = units.map((u) => u.carpet);
  if (!units.length || Math.min(...sizes) !== min || Math.max(...sizes) !== max) return null;
  if (units.some((u) => u.balcony === null)) return null;
  const balcony = units.map((u) => u.balcony!);
  if (!balcony.some(Boolean)) return null;
  const total = units.map((u) => u.carpet + u.balcony!);
  return {
    balconyMinSqft: Math.min(...balcony),
    balconyMaxSqft: Math.max(...balcony),
    totalMinSqft: Math.min(...total),
    totalMaxSqft: Math.max(...total),
  };
}
