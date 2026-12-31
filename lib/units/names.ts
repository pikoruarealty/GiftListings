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

/** A name that says a configuration and nothing else, as the site or a person picked it. */
export const isBareName = (label: string) =>
  /^(studio|penthouse|\d(\.5)? BHK( Duplex| Penthouse)?)$/i.test(label);

/** What a person can say a home is. */
export const HOME_CHOICES = [
  'Studio',
  ...['1', '1.5', '2', '2.5', '3', '3.5', '4', '4.5', '5'].map((n) => `${n} BHK`),
  ...['2', '2.5', '3', '3.5', '4', '4.5', '5'].map((n) => `${n} BHK Duplex`),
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

/** How far a plan's size or range stands from the row's carpet sizes, as a share of the row's. */
function gap(plan: Pick<Plan, 'areaSqft' | 'areaMaxSqft'>, type: Listed): number {
  const low = type.carpetAreaSqft;
  const high = type.carpetAreaMaxSqft ?? low;
  return Math.max(0, low - (plan.areaMaxSqft ?? plan.areaSqft), plan.areaSqft - high) / low;
}

/** A flat as block and number: "A-503" from "A503"; null where it is not one. */
function flatOf(flat: string): { block: string; number: number } | null {
  const found = /^([A-Z]+)\s*-?\s*(\d+)$/i.exec(flat.trim());
  return found ? { block: found[1]!.toUpperCase(), number: Number(found[2]) } : null;
}

/** Where a flat stands on its floor, by tower: "A-3" for A-503. */
const positionOf = (flat: string) => {
  const found = flatOf(flat);
  return found ? `${found.block}-${found.number % 100}` : flat;
};

/** The positions a plan is marked for, where its key plan numbers no whole flats. */
const positionsMarked = (plan: Plan) =>
  (plan.flats ?? []).flatMap((flat) => {
    const found = flatOf(flat);
    return found && found.number < 100 ? [positionOf(flat)] : [];
  });

/**
 * Names homes from key plans that number only positions on a floor. A position may hold one size
 * on most floors and another, such as a duplex, on others: where as many plans mark it as sizes
 * are filed there, they pair in order, the smaller home with the smaller carpet. A size is named
 * where every one of its flats says the same.
 */
export function matchByPositions<P extends Plan>(
  types: Listed[],
  plans: P[],
): Map<string, PlanMatch<P>> {
  const named = plans.flatMap((plan) => {
    const name = HOMES.includes(plan.unitKind) ? homeName(plan) : null;
    return name && positionsMarked(plan).length ? [{ plan, name }] : [];
  });
  const homes = types.filter(
    (t) => HOMES.includes(t.unitKind) && !t.carpetAreaMaxSqft && t.flats?.length,
  );
  const sizesAt = new Map<string, Set<number>>();
  for (const type of homes) {
    for (const flat of type.flats!) {
      const at = positionOf(flat);
      sizesAt.set(at, (sizesAt.get(at) ?? new Set()).add(type.carpetAreaSqft));
    }
  }
  const paired = new Map<string, (typeof named)[number]>();
  for (const [at, sizes] of sizesAt) {
    // One plan for each name that marks the position, smallest home first.
    const marking = [
      ...new Map(
        named
          .filter((n) => positionsMarked(n.plan).includes(at))
          .sort((a, b) => a.plan.areaSqft - b.plan.areaSqft)
          .map((n) => [n.name, n]),
      ).values(),
    ];
    if (marking.length !== sizes.size) continue;
    [...sizes].sort((a, b) => a - b).forEach((size, i) => paired.set(`${at}|${size}`, marking[i]!));
  }
  return new Map(
    homes.flatMap((type) => {
      const found = type.flats!.map((f) => paired.get(`${positionOf(f)}|${type.carpetAreaSqft}`));
      const said = found.filter((x) => x !== undefined);
      if (new Set(said.map((x) => x.name)).size !== 1) return [];
      // A flat no plan accounts for leaves it for a person.
      const doubtful = said.length < found.length;
      return [[type.id, { ...said[0]!, on: 'flats' as const, doubtful }]];
    }),
  );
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
  // The brochure naming the very flats settles it.
  if (type.flats?.length) {
    const printed = named.find(({ plan }) => {
      const marked = [...(plan.flats ?? []), ...flatsIn(plan.label)].map((f) => {
        const flat = flatOf(f);
        return flat ? `${flat.block}-${flat.number}` : f;
      });
      return type.flats!.every((f) => {
        const flat = flatOf(f);
        return !!flat && flat.number >= 100 && marked.includes(`${flat.block}-${flat.number}`);
      });
    });
    if (printed) return { ...printed, on: 'flats', doubtful: false };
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
      off: (p) => (p.areaBasis === 'carpet' && gap(p, type) <= CARPET_CLOSE ? gap(p, type) : null),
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
        gap(p, type) <= BALCONY_CARPET_CLOSE
          ? gap(p, type)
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
