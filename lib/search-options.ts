import type { Mode, UnitKind } from '@/data/types';
import { formatInr } from '@/lib/format';
import { UNIT_KIND_LABEL } from '@/lib/rules';

/**
 * What the search bar and filter sheet offer for each mode. Residential picks a home type
 * and BHK; Commercial picks a space type.
 */
export const MODE_UNIT_KINDS: Record<Mode, UnitKind[]> = {
  residential: ['apartment', 'penthouse'],
  commercial: [
    'office',
    'full_floor_plate',
    'retail_showroom',
    'coworking_managed',
    'hospitality_unit',
  ],
};

export const BEDROOM_OPTIONS = [1, 2, 3, 4] as const;

const LAC = 100_000;
const CR = 10_000_000;

/** Sale budgets in rupees. Rent and lease amounts are "On request", so they have none. */
export const BUDGET_STEPS: Record<Mode, number[]> = {
  residential: [50 * LAC, 75 * LAC, CR, 1.5 * CR, 2 * CR, 3 * CR, 5 * CR],
  commercial: [50 * LAC, CR, 2 * CR, 3 * CR, 5 * CR, 10 * CR, 25 * CR],
};

export const AREA_STEPS_SQFT = [500, 750, 1000, 1500, 2000, 3000, 5000, 10000];

/** "Budget", "Under ₹1 Cr", "Above ₹2 Cr" or "₹1 Cr – ₹2 Cr". */
export function budgetSummary(min?: number, max?: number): string {
  if (min && max) return `${formatInr(min)} – ${formatInr(max)}`;
  if (min) return `Above ${formatInr(min)}`;
  if (max) return `Under ${formatInr(max)}`;
  return 'Budget';
}

/** "Flat +1": the first picked option plus a count of the others. */
export function configSummary(mode: Mode, kinds: UnitKind[], bedrooms: number[]): string {
  const picked = [
    ...[...bedrooms].sort().map((b) => `${b} BHK`),
    ...kinds.map((k) => UNIT_KIND_LABEL[k]),
  ];
  if (!picked.length) return mode === 'residential' ? 'BHK & home type' : 'Space type';
  return picked.length === 1 ? picked[0] : `${picked[0]} +${picked.length - 1}`;
}

/** Keep min ≤ max when the visitor picks them in either order. */
export function orderedRange(min?: number, max?: number): [number?, number?] {
  return min && max && min > max ? [max, min] : [min, max];
}
