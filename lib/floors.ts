import type { ReadFloor } from '@/lib/ai/brochure-reading';
import { floorLevel } from '@/lib/rera/floor';
import type { FloorGroup, UnitKind } from '@/data/types';

/** Turns a register's unit list into the rows of a floor table. */

export interface RegisteredFloor {
  /** "GF", "1", "12A". In building order. */
  floor: string;
  units: { use: UnitKind; carpetSqft: number }[];
}

/** A register always states the units and their sizes. */
export type FloorRun = Pick<FloorGroup, 'floorFrom' | 'floorTo' | 'unitKind'> & {
  unitsPerFloor: number;
  carpetMinSqft: number;
  carpetMaxSqft: number;
};

/** Where a floor sits in the building. "12A" is what a tower calls its 13th floor. */
function level(floor: string): number {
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

    if (last && last.shape === shape && level(floor) === last.level + 1) {
      open.forEach((row, i) => {
        row.floorTo = floor;
        row.carpetMinSqft = Math.min(row.carpetMinSqft, rows[i]!.carpetMinSqft);
        row.carpetMaxSqft = Math.max(row.carpetMaxSqft, rows[i]!.carpetMaxSqft);
      });
    } else {
      open = rows;
      out.push(...rows);
    }
    last = { level: level(floor), shape };
  }
  return out;
}

/** "Ground – 2", "12A", "20 – 23". */
export function floorRangeLabel(from: string, to: string): string {
  const name = (f: string) => (f === 'GF' ? 'Ground' : f);
  return from === to ? name(from) : `${name(from)} – ${name(to)}`;
}

/** "Ground floor" -> "GF", "3rd" -> "3", "Basement" -> "B1"; null for anything else. */
export function floorLabel(value: unknown): string | null {
  const text = String(value ?? '')
    .toUpperCase()
    .replace(/\bFLOOR\b|\bLEVEL\b/g, '')
    .trim();
  if (/^(G|GF|GR|GROUND|0)$/.test(text)) return 'GF';
  const basement = /^(?:B|BASEMENT)[\s-]*([1-9])?$/.exec(text);
  if (basement) return `B${basement[1] ?? 1}`;
  const numbered = /^(\d{1,2})(?:ST|ND|RD|TH|(A))?$/.exec(text);
  return numbered ? `${Number(numbered[1])}${numbered[2] ?? ''}` : null;
}

type Held = Pick<
  FloorGroup,
  'floorFrom' | 'floorTo' | 'unitKind' | 'unitsPerFloor' | 'floorSqft' | 'floorAreaBasis'
>;

export interface FloorCompare<R> {
  /**
   * `new`: nothing of that use on those floors. `adds`: agrees with the table and says more.
   * `differs`: says something else, or covers other floors. `same`: nothing to take from it.
   */
  state: 'new' | 'adds' | 'differs' | 'same';
  /** The table's rows of that use on those floors. */
  rows: R[];
  /** False where the floors do not line up, so a person has to edit the table. */
  canCopy: boolean;
}

/** What a floor a brochure states adds to, or says against, the table as it stands. */
export function compareFloor<R extends Held>(read: Held, table: R[]): FloorCompare<R> {
  const from = floorLevel(read.floorFrom);
  const to = floorLevel(read.floorTo);
  const rows = table.filter(
    (r) =>
      r.unitKind === read.unitKind &&
      floorLevel(r.floorFrom) <= to &&
      floorLevel(r.floorTo) >= from,
  );
  if (!rows.length) return { state: 'new', rows, canCopy: true };

  const inside = rows.every((r) => floorLevel(r.floorFrom) >= from && floorLevel(r.floorTo) <= to);
  const covered = rows.reduce(
    (sum, r) => sum + floorLevel(r.floorTo) - floorLevel(r.floorFrom) + 1,
    0,
  );
  const whole = inside && covered >= to - from + 1;
  const clash = rows.some(
    (r) =>
      (read.unitsPerFloor != null &&
        r.unitsPerFloor != null &&
        read.unitsPerFloor !== r.unitsPerFloor) ||
      (read.floorSqft != null &&
        r.floorSqft != null &&
        (read.floorSqft !== r.floorSqft || read.floorAreaBasis !== r.floorAreaBasis)),
  );
  const more = rows.some(
    (r) =>
      (read.unitsPerFloor != null && r.unitsPerFloor == null) ||
      (read.floorSqft != null && r.floorSqft == null),
  );
  const state = clash || !whole ? 'differs' : more ? 'adds' : 'same';
  return { state, rows, canCopy: inside };
}

/** A floor read from a brochure, as the table holds it. */
export const statedFloor = (f: ReadFloor) => ({
  floorFrom: f.floorFrom,
  floorTo: f.floorTo,
  unitKind: f.unitKind,
  unitsPerFloor: f.unitsPerFloor,
  floorSqft: f.floorSqft,
  floorAreaBasis: f.areaBasis,
});
