import type { ReadFloor } from '@/lib/ai/brochure-reading';
import { floorLevel } from '@/lib/rera/floor';
import { reraKey } from '@/lib/rera/rera-area';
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
   * `differs`: says something else, or covers floors the table does not. `same`: nothing to take.
   */
  state: 'new' | 'adds' | 'differs' | 'same';
  /** The table's rows of that use on those floors. */
  rows: R[];
  /** False where a row would have to be cut at a floor whose label cannot be worked out. */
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

  const covered = rows.reduce(
    (sum, r) =>
      sum + Math.min(to, floorLevel(r.floorTo)) - Math.max(from, floorLevel(r.floorFrom)) + 1,
    0,
  );
  const all = covered >= to - from + 1;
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
  const state = clash || !all ? 'differs' : more ? 'adds' : 'same';

  // Podium floors ("2P1") have no floor "above" or "below" that can be named.
  const inside = rows.every((r) => floorLevel(r.floorFrom) >= from && floorLevel(r.floorTo) <= to);
  const numbered = [read, ...rows].every(
    (r) => Number.isInteger(floorLevel(r.floorFrom)) && Number.isInteger(floorLevel(r.floorTo)),
  );
  return { state, rows, canCopy: numbered || (inside && all) };
}

interface Run {
  floorFrom: string;
  floorTo: string;
}

/**
 * How the table's rows are cut so that a brochure's floors can be written over part of them:
 * what each row keeps of the range, what of it stays as it was, and the floors no row covers.
 * `labels` are the building's own floor names, so that "12A" is not written as "13".
 */
export function cutFloors<R extends Run>(read: Run, rows: R[], labels: string[] = []) {
  const known = [...labels, ...[read, ...rows].flatMap((r) => [r.floorFrom, r.floorTo])];
  const at = (level: number) =>
    known.find((label) => floorLevel(label) === level) ??
    (level === 0 ? 'GF' : level < 0 ? `B${-level}` : String(level));
  const from = floorLevel(read.floorFrom);
  const to = floorLevel(read.floorTo);
  const parts = rows.map((row) => {
    const below = floorLevel(row.floorFrom) < from;
    const above = floorLevel(row.floorTo) > to;
    return {
      row,
      floorFrom: below ? read.floorFrom : row.floorFrom,
      floorTo: above ? read.floorTo : row.floorTo,
      rest: [
        ...(below ? [{ floorFrom: row.floorFrom, floorTo: at(from - 1) }] : []),
        ...(above ? [{ floorFrom: at(to + 1), floorTo: row.floorTo }] : []),
      ],
    };
  });
  const gaps: Run[] = [];
  let next = from;
  for (const row of [...rows].sort((a, b) => floorLevel(a.floorFrom) - floorLevel(b.floorFrom))) {
    const start = floorLevel(row.floorFrom);
    if (start > next) gaps.push({ floorFrom: at(next), floorTo: at(start - 1) });
    next = Math.max(next, floorLevel(row.floorTo) + 1);
  }
  if (rows.length && next <= to) gaps.push({ floorFrom: at(next), floorTo: read.floorTo });
  return { parts, gaps };
}

/** Neighbouring floors a brochure draws one at a time, with the same on each, as one run. */
export function joinFloors(floors: ReadFloor[]): ReadFloor[] {
  const same = (a: ReadFloor, b: ReadFloor) =>
    a.unitKind === b.unitKind &&
    a.unitsPerFloor === b.unitsPerFloor &&
    a.floorSqft === b.floorSqft &&
    a.areaBasis === b.areaBasis;
  const sorted = [...floors].sort((a, b) => floorLevel(a.floorFrom) - floorLevel(b.floorFrom));
  const out: ReadFloor[] = [];
  for (const floor of sorted) {
    const at = out.findIndex(
      (held) => same(held, floor) && floorLevel(floor.floorFrom) === floorLevel(held.floorTo) + 1,
    );
    if (at < 0) out.push({ ...floor });
    else out[at]!.floorTo = floor.floorTo;
  }
  return out;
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

/** Everything a row says apart from which floors it is. */
type Said = Run &
  Pick<
    FloorGroup,
    | 'unitKind'
    | 'unitsPerFloor'
    | 'carpetMinSqft'
    | 'carpetMaxSqft'
    | 'floorSqft'
    | 'floorAreaBasis'
    | 'floorPlanMediaId'
    | 'reraArea'
  > & { partAnswer?: string | null; partMinSqft?: number | null; partAnsweredOn?: string | null };

/**
 * The rows of a floor table that say the same thing, to show as one line: lines from the bottom of
 * the building up, and each line's rows likewise. Only for showing; the rows stay as they are.
 */
export function sameFloors<R extends Said>(rows: R[]): R[][] {
  const lines = new Map<string, R[]>();
  for (const row of [...rows].sort((a, b) => floorLevel(a.floorFrom) - floorLevel(b.floorFrom))) {
    const said = JSON.stringify([
      row.unitKind,
      row.unitsPerFloor,
      row.carpetMinSqft,
      row.carpetMaxSqft,
      reraKey(row.reraArea),
      row.floorSqft ?? null,
      // Without a size the kind of area says nothing.
      row.floorSqft ? (row.floorAreaBasis ?? 'not_stated') : null,
      row.floorPlanMediaId,
      row.partAnswer ?? null,
      row.partMinSqft ?? null,
      row.partAnsweredOn ?? null,
    ]);
    const line = lines.get(said);
    if (line) line.push(row);
    else lines.set(said, [row]);
  }
  return [...lines.values()];
}

/** "4 – 6", "10", "14": a line's floors, neighbouring rows run together. */
export function floorRanges(line: Run[]): string[] {
  const runs: Run[] = [];
  for (const row of line) {
    const last = runs.at(-1);
    if (last && floorLevel(row.floorFrom) === floorLevel(last.floorTo) + 1) {
      last.floorTo = row.floorTo;
    } else {
      runs.push({ floorFrom: row.floorFrom, floorTo: row.floorTo });
    }
  }
  return runs.map((r) => floorRangeLabel(r.floorFrom, r.floorTo));
}
