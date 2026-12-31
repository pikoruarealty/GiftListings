/**
 * What a home type is called, and which of a brochure's plans is which filed size. GujRERA lists
 * homes by size alone, so those are first named "1156 sq ft home"; the bedrooms come from the
 * brochure, matched on its sizes.
 */
import type { ReraArea, UnitKind } from '@/data/types';

/** The name an import gives a home it knows only by size. */
export const BY_SIZE = / sq ft home$/;

/** A label that does not say what the home is: by its size, or the developer's own "Type F". */
export const unnamed = (label: string) =>
  BY_SIZE.test(label) || /^type [a-z]?\d{0,2}$/i.test(label);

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
export function homeName(plan: Pick<Plan, 'unitKind' | 'bedrooms' | 'duplex'>): string | null {
  const beds = plan.bedrooms ? `${plan.bedrooms} BHK` : null;
  if (plan.unitKind === 'penthouse') return beds ? `${beds} Penthouse` : 'Penthouse';
  if (plan.duplex) return beds ? `${beds} Duplex` : 'Duplex';
  return beds;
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

const HOMES: UnitKind[] = ['apartment', 'penthouse'];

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
