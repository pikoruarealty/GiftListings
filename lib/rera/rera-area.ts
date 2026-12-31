/**
 * "RERA area", our own name (user, 2026-12-30): the carpet area GujRERA files for a unit plus the
 * exclusive balcony and terrace area filed beside it. The RERA Act has no such term, and its
 * carpet area leaves both out, so the two are always shown beside the total and carpet is never
 * overwritten.
 */
import type { ProjectType, ReraArea, UnitKind } from '@/data/types';
import { kindOf, floorOf } from './draft';
import { floorLevel } from './floor';
import type { ListedUnit } from './unit-list';

const SQFT_PER_SQM = 10.7639;
export const sqftOf = (sqm: number) => Math.round(sqm * SQFT_PER_SQM);

/** GujRERA's `areaofExBalcony`: balcony, veranda and open terrace together. Null when not filed. */
export function balconySqmOf(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const sqm = Number(value);
  return sqm >= 0 && sqm <= 5000 ? sqm : null;
}

/** Null when any unit has no figure filed, or none has a balcony or terrace to add. */
export function reraAreaOf(units: ListedUnit[]): ReraArea | null {
  if (!units.length || units.some((u) => u.balconySqm == null)) return null;
  const balcony = units.map((u) => sqftOf(u.balconySqm!));
  if (!balcony.some(Boolean)) return null;
  // Added in square feet, so the total always equals the two figures shown beside it.
  const total = units.map((u, i) => sqftOf(u.carpetSqm) + balcony[i]!);
  return {
    balconyMinSqft: Math.min(...balcony),
    balconyMaxSqft: Math.max(...balcony),
    totalMinSqft: Math.min(...total),
    totalMaxSqft: Math.max(...total),
  };
}

/** The figures in one order: the database hands a stored object back with its own. */
export const reraKey = (area: ReraArea | null | undefined) =>
  area
    ? [area.balconyMinSqft, area.balconyMaxSqft, area.totalMinSqft, area.totalMaxSqft].join()
    : '';

const spans = (units: ListedUnit[], min: number, max: number) => {
  const sizes = units.map((u) => sqftOf(u.carpetSqm));
  return sizes.length > 0 && Math.min(...sizes) === min && Math.max(...sizes) === max;
};

/**
 * The filed units a unit type stands for, or null. Its carpet figures must be theirs to the square
 * foot: a figure from a brochure that is merely near may be another home.
 */
export function unitsOfType(
  type: { unitKind: UnitKind; carpetAreaSqft: number; carpetAreaMaxSqft: number | null },
  units: ListedUnit[],
  projectType: ProjectType,
): ListedUnit[] | null {
  const { carpetAreaSqft: min, carpetAreaMaxSqft: max } = type;
  const held = units.filter((u) => {
    const size = sqftOf(u.carpetSqm);
    return kindOf(u.usage, projectType) === type.unitKind && size >= min && size <= (max ?? min);
  });
  return spans(held, min, max ?? min) ? held : null;
}

/** The filed units a row of the floor table stands for, or null: same count and same carpet sizes. */
export function unitsOfFloors(
  row: {
    unitKind: UnitKind;
    floorFrom: string;
    floorTo: string;
    unitsPerFloor: number | null;
    carpetMinSqft: number | null;
    carpetMaxSqft: number | null;
  },
  units: ListedUnit[],
  projectType: ProjectType,
): ListedUnit[] | null {
  if (row.carpetMinSqft === null) return null;
  const [from, to] = [floorLevel(row.floorFrom), floorLevel(row.floorTo)];
  const floors = new Map<string, ListedUnit[]>();
  for (const unit of units) {
    if (kindOf(unit.usage, projectType) !== row.unitKind) continue;
    const floor = floorOf(unit.number);
    if (!floor) continue;
    const level = floorLevel(floor);
    if (level >= from && level <= to) floors.set(floor, [...(floors.get(floor) ?? []), unit]);
  }
  const counted = [...floors.values()].every(
    (held) => row.unitsPerFloor === null || held.length === row.unitsPerFloor,
  );
  const held = [...floors.values()].flat();
  return counted && spans(held, row.carpetMinSqft, row.carpetMaxSqft ?? row.carpetMinSqft)
    ? held
    : null;
}
