/** Rules of the unit inventory shared by the data layer and the screens. */
import type { InventoryUse, Mode, SizeBandCount, UnitKind } from '@/data/types';
import { floorLevel } from '@/lib/rera/floor';

/** A filing older than this many days is marked: its bookings may well have changed. */
export const OLD_FILING_DAYS = 365;

export const USE_OF: Record<UnitKind, InventoryUse> = {
  apartment: 'home',
  penthouse: 'home',
  hospitality_unit: 'home',
  office: 'office',
  full_floor_plate: 'office',
  coworking_managed: 'office',
  retail_showroom: 'shop',
  restaurant: 'shop',
};

export const USE_LABEL: Record<InventoryUse, string> = {
  home: 'Homes',
  office: 'Offices',
  shop: 'Shops',
};

export const inMode = (unitKind: UnitKind, mode: Mode): boolean =>
  (USE_OF[unitKind] === 'home') === (mode === 'residential');

/** Where each band of carpet sizes begins, in sq ft. */
const BANDS: Record<InventoryUse, number[]> = {
  home: [0, 500, 1000, 2000, 3500],
  office: [0, 500, 1000, 2500, 5000],
  shop: [0, 500, 1000, 2500, 5000],
};

export function bandOf(
  use: InventoryUse,
  sqft: number,
): Pick<SizeBandCount, 'minSqft' | 'maxSqft'> {
  const starts = BANDS[use];
  const at = starts.findLastIndex((start) => sqft >= start);
  const next = starts[at + 1];
  return { minSqft: starts[at]!, maxSqft: next ? next - 1 : null };
}

/** A floor as a height: ground is 0. Null when the unit states no floor. */
export const heightOf = (floor: string | null): number | null => (floor ? floorLevel(floor) : null);
