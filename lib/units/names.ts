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
  /** The printed "RERA carpet + balcony + wash", which GujRERA's carpet and balcony add up to. */
  reraSqft?: number | null;
  /** The flats the plan is marked for, as "A-3302". */
  flats?: string[];
  page: number | null;
}

/** "Flex Studio", not "1 BHK | Studio". */
const isStudio = (label: string) => /\bstudio\b/i.test(label) && !/BHK/i.test(label);

/** The flat numbers a plan is printed for: "(A-3302, B-3302)". */
export const flatsIn = (label: string) =>
  [...label.matchAll(/\b([A-Z])\s*-\s*(\d{3,4})\b/g)].map((m) => `${m[1]}-${m[2]}`);

/** "3 BHK", "4 BHK Duplex", "Penthouse"; null where the plan does not say enough. */
export function homeName(
  plan: Pick<Plan, 'unitKind' | 'bedrooms' | 'duplex'> & { label?: string },
): string | null {
  const label = plan.label ?? '';
  if (isStudio(label)) return 'Studio';
  const count = plan.bedrooms ?? bedsIn(label);
  const beds = count ? `${count} BHK` : null;
  if (plan.unitKind === 'penthouse' || /penthouse/i.test(label))
    return beds ? `${beds} Penthouse` : 'Penthouse';
  if (plan.duplex || /duplex/i.test(label)) return beds ? `${beds} Duplex` : 'Duplex';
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
  // A studio has no bedroom of its own, whatever a plan counted.
  if (isStudio(row.label)) return { ...row, bedrooms: null };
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
  /** The filed flat numbers of this size. */
  flats?: string[];
}

/**
 * `flats` is the plan printed for these flat numbers; `carpet`, `exact`, `rera` and `total` agree
 * on an area; `balcony` only on the balcony, with carpet nearby.
 */
export type MatchedOn = 'flats' | 'carpet' | 'exact' | 'rera' | 'total' | 'balcony';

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
/** Both are printed to the square foot or finer, so they differ only by rounding. */
const RERA_SQFT = 1.5;
/** How far a brochure's carpet may stand from the filed one when the balconies agree. */
const BALCONY_CARPET_CLOSE = 0.08;

/** How far `size` is outside the row's carpet sizes, as a share of them. */
function gap(size: number, type: Listed): number {
  const low = type.carpetAreaSqft;
  const high = type.carpetAreaMaxSqft ?? low;
  return Math.max(0, low - size, size - high) / low;
}

/**
 * What a flat may be marked as: itself ("A-503") and its position on a floor ("A-3"), which is
 * all many key plans number.
 */
function spotsOf(flat: string): string[] {
  const found = /^([A-Z]+)\s*-?\s*(\d+)$/i.exec(flat.trim());
  if (!found) return [flat];
  const [block, number] = [found[1]!.toUpperCase(), Number(found[2])];
  return number < 100 ? [`${block}-${number}`] : [`${block}-${number}`, `${block}-${number % 100}`];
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
  // The brochure naming the very flats, or their positions on a floor, settles it.
  if (type.flats?.length) {
    const filed = type.flats.map(spotsOf);
    const printed = named.filter(({ plan }) => {
      const marked = new Set(
        [...(plan.flats ?? []), ...flatsIn(plan.label)].map((f) => spotsOf(f)[0]),
      );
      return filed.every((spots) => spots.some((spot) => marked.has(spot)));
    });
    if (printed.length) {
      const doubtful = new Set(printed.map((p) => p.name)).size > 1;
      return { ...printed[0]!, on: 'flats', doubtful };
    }
  }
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
      on: 'rera',
      off: (p) => {
        if (!total || !p.reraSqft) return null;
        const away = Math.max(0, total.totalMinSqft - p.reraSqft, p.reraSqft - total.totalMaxSqft);
        return away <= RERA_SQFT ? away / total.totalMinSqft : null;
      },
    },
    {
      // A figure not called carpet that is the filed carpet to the square foot.
      on: 'exact',
      off: (p) =>
        !type.carpetAreaMaxSqft &&
        p.areaSqft !== p.reraSqft &&
        Math.abs(p.areaSqft - type.carpetAreaSqft) < 1
          ? 0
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
    // A figure the brochure does not call anything can meet carpet plus balcony by chance (a
    // saleable area did): it is certain only where the balcony it prints agrees too.
    const unsaid = on === 'total' && best.plan.areaBasis === 'not_stated' && !best.plan.balconySqft;
    const doubtful = rival || unsaid || on === 'balcony' || otherBalcony(best.plan);
    return { plan: best.plan, name: best.name, on, doubtful };
  }
  return null;
}
