/**
 * How a building's space answers a size asked for, tried in this order (user, 2026-12-30): a space
 * of about that size, whole floors together, units on one floor, part of a whole floor.
 *
 * An office, shop or showroom is never split: only a whole floor sold as one space may be asked
 * about, and only as a question to the owner. Carpet area is never added to, or passed off as,
 * another kind of area.
 */
import { USE_OF } from '@/lib/inventory';
import { floorRangeLabel } from '@/lib/floors';
import { floorLevel } from '@/lib/rera/floor';
import { LARGE_SQFT } from '@/lib/space';
import type { FloorAreaBasis, SpaceFit, UnitKind } from '../types';
import type { FloorGroupRow } from './rows';

/** "About that size": up to a quarter over, where no upper size was given. */
const ABOUT = 1.25;
/** The least part of a floor worth asking an owner about, unless they have said otherwise. */
const PART_SHARE = 0.25;

/** Best first, for ordering results. */
export const FIT_RANK: Record<SpaceFit['kind'], number> = {
  space: 0,
  floors: 1,
  units: 2,
  part: 3,
  larger: 4,
};

export interface SizeAsk {
  minSqft: number | null;
  maxSqft: number | null;
  /** The visitor said several units will do, whatever the size. */
  together: boolean;
}

/** The one figure a visitor meant: a range given for "about 50,000" means its middle. */
export const wantedSqft = ({ minSqft, maxSqft }: SizeAsk): number =>
  minSqft && maxSqft ? Math.round((minSqft + maxSqft) / 2) : (minSqft ?? maxSqft ?? 0);

/** Offices and whole office floors are the same space under two names. */
const sameSpace = (a: UnitKind, b: UnitKind) =>
  a === b || (USE_OF[a] === 'office' && USE_OF[b] === 'office' && a !== 'coworking_managed');

const levels = (row: FloorGroupRow): [number, number] => [
  floorLevel(row.floorFrom),
  floorLevel(row.floorTo),
];

/** How many floors the row stands for. */
function floorsIn(row: FloorGroupRow): number {
  const [from, to] = levels(row);
  const count = Math.floor(to) - Math.floor(from) + 1;
  return count >= 1 ? count : 1;
}

/** Nothing else is listed on these floors, so what the row holds is the floor. */
function alone(row: FloorGroupRow, all: FloorGroupRow[]): boolean {
  const [from, to] = levels(row);
  return !all.some((other) => {
    if (other === row) return false;
    const [a, b] = levels(other);
    return a <= to && b >= from;
  });
}

/** The floor is one space. */
const oneSpace = (row: FloorGroupRow) =>
  row.unitsPerFloor === 1 || row.unitKind === 'full_floor_plate';

/** One floor's carpet area: as printed, else its units at their smallest. */
export function floorCarpet(row: FloorGroupRow): number | null {
  if (row.floorAreaBasis === 'carpet' && row.floorSqft) return row.floorSqft;
  if (row.unitsPerFloor && row.carpetMinSqft) {
    return Math.round(row.unitsPerFloor * row.carpetMinSqft);
  }
  return null;
}

/** The floor's size whatever kind it is, with the kind. */
export function floorSize(row: FloorGroupRow): { sqft: number; basis: FloorAreaBasis } | null {
  const carpet = floorCarpet(row);
  if (carpet) return { sqft: carpet, basis: 'carpet' };
  return row.floorSqft ? { sqft: row.floorSqft, basis: row.floorAreaBasis ?? 'not_stated' } : null;
}

/** Whole floors added up, biggest first, until the ask is reached. */
function wholeFloors(
  rows: FloorGroupRow[],
  all: FloorGroupRow[],
  min: number,
  most: number,
  cap: number,
): SpaceFit | null {
  const floors = rows
    .filter((r) => alone(r, all))
    .flatMap((r) => {
      const sqft = floorCarpet(r);
      // A floor bigger than the ask is not one of several.
      return sqft && sqft <= most
        ? Array.from({ length: floorsIn(r) }, () => ({ sqft, single: oneSpace(r) }))
        : [];
    })
    .sort((a, b) => b.sqft - a.sqft);
  let total = 0;
  for (const [i, floor] of floors.entries()) {
    total += floor.sqft;
    if (total < min) continue;
    // One floor of several units is answered by its units, which says how many are needed.
    if (i === 0 && !floor.single) return null;
    return total <= cap ? { kind: 'floors', floors: i + 1, sqft: total } : null;
  }
  return null;
}

/** As few units on one floor as reach the ask, at their smallest. */
function onOneFloor(rows: FloorGroupRow[], min: number, cap: number): SpaceFit | null {
  const found = rows.flatMap((r) => {
    if (!r.unitsPerFloor || r.unitsPerFloor < 2 || !r.carpetMinSqft) return [];
    const units = Math.ceil(min / r.carpetMinSqft);
    const sqft = Math.round(units * r.carpetMinSqft);
    return units <= r.unitsPerFloor && sqft <= cap ? [{ units, sqft }] : [];
  });
  found.sort((a, b) => a.units - b.units || a.sqft - b.sqft);
  return found[0] ? { kind: 'units', ...found[0] } : null;
}

/** The smallest whole floor a part of which is worth asking about. */
function partOfFloor(
  rows: FloorGroupRow[],
  all: FloorGroupRow[],
  wanted: number,
): Extract<SpaceFit, { kind: 'part' }> | null {
  const found = rows.flatMap((r) => {
    if (r.partAnswer === 'refused' || !oneSpace(r) || !alone(r, all)) return [];
    const size = floorSize(r);
    if (!size || size.sqft <= wanted) return [];
    const agreed = r.partAnswer === 'agrees' ? r.partMinSqft : null;
    const least = agreed ?? Math.max(size.sqft * PART_SHARE, LARGE_SQFT);
    return wanted >= least
      ? [
          {
            kind: 'part' as const,
            floors: floorRangeLabel(r.floorFrom, r.floorTo),
            floorSqft: size.sqft,
            basis: size.basis,
            wantedSqft: wanted,
          },
        ]
      : [];
  });
  found.sort((a, b) => a.floorSqft - b.floorSqft);
  return found[0] ?? null;
}

export interface SpaceAnswer {
  fit: SpaceFit | null;
  /** Counts as answering the search. A suggestion on another kind of area does not. */
  met: boolean;
  /** The most one floor's units come to, for saying how far a building falls short. */
  floorSqft: number | null;
}

export function spaceFor(
  unit: { unitKind: UnitKind; carpetSqft: number; largestSqft: number },
  floors: FloorGroupRow[],
  ask: SizeAsk,
): SpaceAnswer {
  const min = ask.minSqft ?? 0;
  const large = wantedSqft(ask) >= LARGE_SQFT;
  const max = ask.maxSqft ?? Number.MAX_SAFE_INTEGER;
  const about = ask.maxSqft ?? (large ? min * ABOUT : Number.MAX_SAFE_INTEGER);
  // Homes are never added together or split.
  const workplace = USE_OF[unit.unitKind] !== 'home';
  const rows = workplace ? floors.filter((r) => sameSpace(r.unitKind, unit.unitKind)) : [];
  const combine = min > 0 && (large || ask.together);
  const sizes = rows.flatMap((r) => floorCarpet(r) ?? []);
  const floorSqft = combine && sizes.length ? Math.max(...sizes) : null;
  const answer = (fit: SpaceFit | null, met = fit != null): SpaceAnswer => ({
    fit,
    met,
    floorSqft,
  });

  // A size that is not known answers nothing.
  if (unit.largestSqft > 0 && unit.largestSqft >= min && unit.carpetSqft <= about) {
    return answer({ kind: 'space' });
  }
  if (combine) {
    const together = wholeFloors(rows, floors, min, about, max) ?? onOneFloor(rows, min, max);
    if (together) return answer(together);
  }
  const bigger: SpaceFit | null =
    ask.maxSqft == null && min > 0 && unit.carpetSqft > about
      ? { kind: 'larger', sqft: unit.carpetSqft }
      : null;
  const part = large && min > 0 ? partOfFloor(rows, floors, wantedSqft(ask)) : null;
  if (part) return answer(part, part.basis === 'carpet' || bigger != null);
  return answer(bigger);
}
