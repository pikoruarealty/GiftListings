/**
 * What a home type is called, and which of a brochure's plans is which filed size. A home is named
 * by its configuration ("1.5 BHK", "4 BHK Duplex", "Penthouse") and never by its size. GujRERA
 * lists homes by size alone, so those are first just "Apartment"; the bedrooms come from the
 * brochure, matched on its sizes, or from a person.
 */
import type { ReraArea, UnitKind } from '@/data/types';

/** The name imports used to give a home they knew only by size. */
export const BY_SIZE = / sq ft home$/;

export const HOMES: UnitKind[] = ['apartment', 'penthouse'];

/** The name of a home whose bedrooms nothing states. */
export const plainName = (kind: UnitKind) => (kind === 'penthouse' ? 'Penthouse' : 'Apartment');

/** A label that does not say what the home is: its type, its size, or the developer's "Type F". */
export const unnamed = (label: string) =>
  BY_SIZE.test(label) || /^apartment$/i.test(label) || /^type [a-z]?\d{0,2}$/i.test(label);

/** The bedrooms a name states: 1.5 for "1.5 BHK Type C1"; null where it states none or several. */
export function bedsIn(label: string): number | null {
  if (/\d\s*(&|\/|,|\+|-|and|to)\s*\d(\.5)?\s*-?\s*BHK/i.test(label)) return null;
  const found = /(?<![\d.])([1-9](?:\.5)?)\s*-?\s*BHK/i.exec(label);
  return found ? Number(found[1]) : null;
}

/** What a plan says about one home. */
export interface Plan {
  label: string;
  unitKind: UnitKind;
  bedrooms: number | null;
  duplex?: boolean;
  areaSqft: number;
  areaMaxSqft: number | null;
  areaBasis: 'carpet' | 'not_stated';
  balconySqft?: number | null;
  page: number | null;
}

/** "3 BHK", "4 BHK Duplex", "Penthouse"; null where the plan does not say enough. */
export function homeName(
  plan: Pick<Plan, 'unitKind' | 'bedrooms' | 'duplex'> & { label?: string },
): string | null {
  if (!plan.bedrooms && /\bstudio\b/i.test(plan.label ?? '')) return 'Studio';
  const count = plan.bedrooms ?? bedsIn(plan.label ?? '');
  const beds = count ? `${count} BHK` : null;
  if (plan.unitKind === 'penthouse') return beds ? `${beds} Penthouse` : 'Penthouse';
  if (plan.duplex) return beds ? `${beds} Duplex` : 'Duplex';
  return beds;
}

/** What a person can say a home is. */
export const HOME_CHOICES = [
  'Studio',
  ...['1', '1.5', '2', '2.5', '3', '3.5', '4', '4.5', '5'].map((n) => `${n} BHK`),
  ...['2', '2.5', '3', '4', '5'].map((n) => `${n} BHK Duplex`),
  'Penthouse',
  ...['3', '4', '5'].map((n) => `${n} BHK Penthouse`),
];

/**
 * A home's row as it is stored: its name follows its bedrooms, a size is never its name, and the
 * count kept is whole (a "1.5 BHK" is filtered as a 1 BHK). Other kinds are left as they are.
 */
export function asHome<T extends { unitKind: UnitKind; label: string; bedrooms?: number | null }>(
  row: T,
): T {
  if (!HOMES.includes(row.unitKind)) return row;
  const count = row.bedrooms ?? bedsIn(row.label);
  const label = !unnamed(row.label)
    ? row.label
    : count
      ? homeName({ unitKind: row.unitKind, bedrooms: count })!
      : BY_SIZE.test(row.label)
        ? plainName(row.unitKind)
        : row.label;
  return { ...row, label, bedrooms: count ? Math.floor(count) || null : null };
}

export interface Listed {
  id: string;
  unitKind: UnitKind;
  carpetAreaSqft: number;
  carpetAreaMaxSqft: number | null;
  reraArea?: ReraArea | null;
}

/** `carpet` and `total` agree on an area; `balcony` only on the balcony, with carpet nearby. */
export type MatchedOn = 'carpet' | 'total' | 'balcony';

export interface PlanMatch<P extends Plan = Plan> {
  plan: P;
  name: string;
  on: MatchedOn;
  /** True where a person should look first. */
  doubtful: boolean;
}

const CARPET_CLOSE = 0.02;
const TOTAL_CLOSE = 0.01;
const BALCONY_SQFT = 2;
/** How far a brochure's carpet may stand from the filed one when the balconies agree. */
const BALCONY_CARPET_CLOSE = 0.08;

/** How far `size` is outside the row's carpet sizes, as a share of them. */
function gap(size: number, type: Listed): number {
  const low = type.carpetAreaSqft;
  const high = type.carpetAreaMaxSqft ?? low;
  return Math.max(0, low - size, size - high) / low;
}

/**
 * The plan that says what a filed home is, or null. Carpet first, then the brochure's one figure
 * against carpet plus balcony, then the balcony with a carpet close by. Where the closest plans
 * would name it differently, the match is left for a person.
 */
export function planFor<P extends Plan>(type: Listed, plans: P[]): PlanMatch<P> | null {
  if (!HOMES.includes(type.unitKind)) return null;
  const named = plans.flatMap((plan) => {
    const name = HOMES.includes(plan.unitKind) ? homeName(plan) : null;
    return name ? [{ plan, name }] : [];
  });
  const total = type.reraArea;
  /** True where the plan and the filing both state a balcony and the two disagree. */
  const otherBalcony = (p: P) =>
    !!p.balconySqft &&
    !!total &&
    (p.balconySqft < total.balconyMinSqft - BALCONY_SQFT ||
      p.balconySqft > total.balconyMaxSqft + BALCONY_SQFT);

  const tiers: { on: MatchedOn; off: (p: P) => number | null }[] = [
    {
      on: 'carpet',
      off: (p) =>
        p.areaBasis === 'carpet' && gap(p.areaSqft, type) <= CARPET_CLOSE
          ? gap(p.areaSqft, type)
          : null,
    },
    {
      on: 'total',
      off: (p) => {
        if (!total || total.totalMinSqft !== total.totalMaxSqft) return null;
        const away = Math.abs(p.areaSqft - total.totalMinSqft) / total.totalMinSqft;
        return away <= TOTAL_CLOSE ? away : null;
      },
    },
    {
      on: 'balcony',
      off: (p) =>
        p.areaBasis === 'carpet' &&
        p.balconySqft &&
        total &&
        p.balconySqft >= total.balconyMinSqft - BALCONY_SQFT &&
        p.balconySqft <= total.balconyMaxSqft + BALCONY_SQFT &&
        gap(p.areaSqft, type) <= BALCONY_CARPET_CLOSE
          ? gap(p.areaSqft, type)
          : null,
    },
  ];

  for (const { on, off } of tiers) {
    const found = named
      .flatMap((n) => {
        const away = off(n.plan);
        return away === null ? [] : [{ ...n, away }];
      })
      // Among plans this close, one whose balcony agrees comes first.
      .sort(
        (a, b) => Number(otherBalcony(a.plan)) - Number(otherBalcony(b.plan)) || a.away - b.away,
      );
    const best = found[0];
    if (!best) continue;
    // A second plan nearly as close with another name leaves it open which this is.
    const rival = found.some(
      (f) =>
        f.name !== best.name &&
        f.away - best.away <= 0.005 &&
        otherBalcony(f.plan) === otherBalcony(best.plan),
    );
    const doubtful = rival || on === 'balcony' || otherBalcony(best.plan);
    return { plan: best.plan, name: best.name, on, doubtful };
  }
  return null;
}
