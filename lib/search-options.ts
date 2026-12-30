import type { Mode, OfferMode, UnitKind } from '@/data/types';
import { formatInr } from '@/lib/format';
import { UNIT_KIND_LABEL } from '@/lib/rules';
import { english, type Values } from '@/i18n/key';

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
    'restaurant',
    'coworking_managed',
    'hospitality_unit',
  ],
};

export const BEDROOM_OPTIONS = [1, 2, 3, 4] as const;

const LAC = 100_000;
const CR = 10_000_000;

/** A translator; code with no visitor's language writes English. */
type T = (text: string, values?: Values) => string;

/** Sale budgets in rupees. */
export const BUDGET_STEPS: Record<Mode, number[]> = {
  residential: [50 * LAC, 75 * LAC, CR, 1.5 * CR, 2 * CR, 3 * CR, 5 * CR],
  commercial: [50 * LAC, CR, 2 * CR, 3 * CR, 5 * CR, 10 * CR, 25 * CR],
};

/** Monthly rent (residential) and lease (commercial) budgets in rupees. */
export const MONTHLY_STEPS: Record<Mode, number[]> = {
  residential: [15_000, 25_000, 35_000, 50_000, 75_000, LAC, 1.5 * LAC],
  commercial: [25_000, 50_000, LAC, 2 * LAC, 5 * LAC, 10 * LAC, 25 * LAC],
};

export function budgetSteps(mode: Mode, offer: OfferMode | undefined): number[] {
  return offer === 'rent' || offer === 'lease' ? MONTHLY_STEPS[mode] : BUDGET_STEPS[mode];
}

export const AREA_STEPS_SQFT = [500, 750, 1000, 1500, 2000, 3000, 5000, 10000];

/** "Budget", "Under ₹1 Cr", "Above ₹2 Cr" or "₹1 Cr – ₹2 Cr". */
export function budgetSummary(
  min?: number,
  max?: number,
  money = formatInr,
  t: T = english,
): string {
  if (min && max) return `${money(min)} – ${money(max)}`;
  if (min) return t('Above {amount}', { amount: money(min) });
  if (max) return t('Under {amount}', { amount: money(max) });
  return t('Budget');
}

/** "Flat +1": the first picked option plus a count of the others. */
export function configSummary(
  mode: Mode,
  kinds: UnitKind[],
  bedrooms: number[],
  t: T = english,
): string {
  const picked = [
    ...[...bedrooms].sort().map((b) => `${b} BHK`),
    ...kinds.map((k) => t(UNIT_KIND_LABEL[k])),
  ];
  if (!picked.length) return t(mode === 'residential' ? 'BHK & home type' : 'Space type');
  return picked.length === 1 ? picked[0] : `${picked[0]} +${picked.length - 1}`;
}

/** Keep min ≤ max when the visitor picks them in either order. */
export function orderedRange(min?: number, max?: number): [number?, number?] {
  return min && max && min > max ? [max, min] : [min, max];
}
