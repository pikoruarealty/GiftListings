import type { FloorGroup, UnitKind } from '@/data/types';

/** Turns a register's unit list into the rows of a floor table. */

export interface RegisteredFloor {
  /** "GF", "1", "12A". In building order. */
  floor: string;
  units: { use: UnitKind; carpetSqft: number }[];
}

export type FloorRun = Pick<
  FloorGroup,
  'floorFrom' | 'floorTo' | 'unitKind' | 'unitsPerFloor' | 'carpetMinSqft' | 'carpetMaxSqft'
>;

/** Where a floor sits in the building. "12A" is what a tower calls its 13th floor. */
export function floorLevel(floor: string): number {
  if (floor === 'GF') return 0;
  const lettered = /^(\d+)A$/.exec(floor);
  return lettered ? Number(lettered[1]) + 1 : Number(floor);
}

/**
 * Joins neighbouring floors that have the same uses and the same number of units of each. A gap
 * in the numbering (an amenity floor, say) always starts a new row, so a range never covers a
 * floor it does not describe.
 */
export function groupFloors(floors: RegisteredFloor[]): FloorRun[] {
  const out: FloorRun[] = [];
  let open: FloorRun[] = [];
  let last: { level: number; shape: string } | null = null;

  for (const { floor, units } of floors) {
    const uses = [...new Set(units.map((u) => u.use))];
    const rows: FloorRun[] = uses.map((use) => {
      const sizes = units.filter((u) => u.use === use).map((u) => u.carpetSqft);
      return {
        floorFrom: floor,
        floorTo: floor,
        unitKind: use,
        unitsPerFloor: sizes.length,
        carpetMinSqft: Math.min(...sizes),
        carpetMaxSqft: Math.max(...sizes),
      };
    });
    const shape = rows.map((r) => `${r.unitKind}:${r.unitsPerFloor}`).join();

    if (last && last.shape === shape && floorLevel(floor) === last.level + 1) {
      open.forEach((row, i) => {
        row.floorTo = floor;
        row.carpetMinSqft = Math.min(row.carpetMinSqft, rows[i]!.carpetMinSqft);
        row.carpetMaxSqft = Math.max(row.carpetMaxSqft, rows[i]!.carpetMaxSqft);
      });
    } else {
      open = rows;
      out.push(...rows);
    }
    last = { level: floorLevel(floor), shape };
  }
  return out;
}

/** "Ground – 2", "12A", "20 – 23". */
export function floorRangeLabel(from: string, to: string): string {
  const name = (f: string) => (f === 'GF' ? 'Ground' : f);
  return from === to ? name(from) : `${name(from)} – ${name(to)}`;
}
