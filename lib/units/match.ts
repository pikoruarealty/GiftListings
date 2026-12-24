import type { UnitKind } from '@/data/types';

/** How far apart two sources' sizes for one home may be: rounding and unit conversion. */
const CLOSE = 0.02;

interface Listed {
  unitKind: UnitKind;
  carpetAreaSqft: number;
  carpetAreaMaxSqft?: number | null;
}

/**
 * The listed unit type that a brochure's unit is, or -1. Homes match on size; shops and
 * offices are listed as one range each, so a size inside the range is that row.
 */
export function sameUnit(
  listed: readonly Listed[],
  read: { unitKind: UnitKind; areaSqft: number; areaBasis: 'carpet' | 'not_stated' },
): number {
  if (read.areaBasis !== 'carpet') return -1;
  return listed.findIndex(
    (u) =>
      u.unitKind === read.unitKind &&
      read.areaSqft >= u.carpetAreaSqft * (1 - CLOSE) &&
      read.areaSqft <= (u.carpetAreaMaxSqft ?? u.carpetAreaSqft) * (1 + CLOSE),
  );
}

const side = (kind: UnitKind) => (kind === 'full_floor_plate' ? 'office' : kind);

/**
 * Whether a brochure's unit should be left out: it gives only a saleable or unnamed area, and
 * the same kind is already listed by carpet area. Two sorts of size side by side would confuse.
 */
export const outranked = (
  listed: readonly (Listed & { areaBasis: 'carpet' | 'not_stated' })[],
  read: { unitKind: UnitKind; areaBasis: 'carpet' | 'not_stated' },
): boolean =>
  read.areaBasis === 'not_stated' &&
  listed.some((u) => u.areaBasis === 'carpet' && side(u.unitKind) === side(read.unitKind));
