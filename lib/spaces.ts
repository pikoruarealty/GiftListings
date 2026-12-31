/**
 * A project's spaces by kind, for the project overview: how many, what sizes, which floors and
 * what price. Only what the record holds: a figure that is not there is left null, never guessed.
 */
import { floorLevel } from '@/lib/rera/floor';
import type { Configuration, FloorGroup, UnitKind } from '@/data/types';

/** The order shown: offices, shops and floor plates first (user, 2026-12-30), then the rest. */
const ORDER: UnitKind[] = [
  'office',
  'retail_showroom',
  'restaurant',
  'full_floor_plate',
  'coworking_managed',
  'apartment',
  'penthouse',
  'hospitality_unit',
];

export interface Space {
  kind: UnitKind;
  units: Configuration[];
  /** Null unless every unit type of this kind says how many it has. */
  count: number | null;
  sizeMin: number;
  sizeMax: number;
  areaIsCarpet: boolean;
  /** RERA area and its balcony part, only where every unit type of this kind has them. */
  rera: { min: number; max: number; balconyMin: number; balconyMax: number } | null;
  /** The lowest and highest floor a floor table puts this kind on. */
  floors: { from: string; to: string } | null;
  forSale: boolean;
  sale: { min: number; max: number } | null;
  /** How it is taken by the month, when it is. */
  monthly: ('rent' | 'lease')[];
  rent: { min: number; max: number } | null;
}

const span = (pairs: (readonly [number, number])[]) =>
  pairs.length
    ? { min: Math.min(...pairs.map((p) => p[0])), max: Math.max(...pairs.map((p) => p[1])) }
    : null;

export function spacesOf(units: Configuration[], floorGroups: FloorGroup[]): Space[] {
  return ORDER.flatMap((kind) => {
    const own = units.filter((u) => u.unitKind === kind);
    if (!own.length) return [];
    const on = floorGroups.filter((f) => f.unitKind === kind);
    const lowest = [...on].sort((a, b) => floorLevel(a.floorFrom) - floorLevel(b.floorFrom))[0];
    const highest = [...on].sort((a, b) => floorLevel(b.floorTo) - floorLevel(a.floorTo))[0];
    const size = span(own.map((u) => [u.carpetAreaSqft, u.carpetAreaMaxSqft ?? u.carpetAreaSqft]))!;
    return [
      {
        kind,
        units: own,
        count: own.every((u) => u.unitsTotal != null)
          ? own.reduce((sum, u) => sum + u.unitsTotal!, 0)
          : null,
        sizeMin: size.min,
        sizeMax: size.max,
        areaIsCarpet: own.every((u) => u.areaIsCarpet),
        rera: own.every((u) => u.reraArea)
          ? {
              min: Math.min(...own.map((u) => u.reraArea!.totalMinSqft)),
              max: Math.max(...own.map((u) => u.reraArea!.totalMaxSqft)),
              balconyMin: Math.min(...own.map((u) => u.reraArea!.balconyMinSqft)),
              balconyMax: Math.max(...own.map((u) => u.reraArea!.balconyMaxSqft)),
            }
          : null,
        floors: lowest && highest ? { from: lowest.floorFrom, to: highest.floorTo } : null,
        forSale: own.some((u) => u.offerModes.includes('buy')),
        sale: span(
          own.flatMap((u) =>
            u.offerModes.includes('buy') && !u.priceOnRequest && u.priceMinInr != null
              ? [[u.priceMinInr, u.priceMaxInr ?? u.priceMinInr] as const]
              : [],
          ),
        ),
        monthly: (['rent', 'lease'] as const).filter((m) =>
          own.some((u) => u.offerModes.includes(m)),
        ),
        rent: span(
          own.flatMap((u) =>
            u.rentMinInr != null ? [[u.rentMinInr, u.rentMaxInr ?? u.rentMinInr] as const] : [],
          ),
        ),
      },
    ];
  });
}
