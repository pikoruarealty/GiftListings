/**
 * A project's units as its latest GujRERA filing lists them, and what they were filed at as
 * figures for a whole group. The filing also carries buyers' names, phones and identity numbers:
 * only the named fields below are read, and a unit's value is used for the group figure and then
 * dropped.
 */
import type { InventoryUnit, ProjectType, UnitKind } from '@/data/types';
import { daysBetween } from '@/lib/dates';
import { floorOf, kindOf } from './draft';
import { floorLevel } from './floor';
import { blocksOf, lastFiling } from './progress';
import { balconySqmOf, sqftOf } from './rera-area';
import { gujreraCall } from './unit-list';

const SQFT_PER_SQM = 10.7639;
/** A figure for fewer units could point at one buyer. */
export const MIN_GROUP = 5;
/** GIFT City's tallest towers are well under this. */
const TALLEST = 70;
/**
 * A unit form is saved shortly before its return is sent: all 30 read on 2026-12-29 were 0 to 6
 * days before. One further off belongs to another return, and its figures to another date.
 */
const FORM_LEAD_DAYS = 45;
const DAY = /^\d{4}-\d{2}-\d{2}/;

export interface FiledRow {
  block: string;
  number: string;
  usage: string;
  carpetSqm: number;
  balconySqm?: number | null;
  booked: boolean | null;
  /** Rupees: the agreement value of a booked unit, or the developer's estimate. Never stored. */
  valueInr: number | null;
  /** The day of a booked unit's agreement, as filed (India time). */
  agreementOn: string | null;
}

export type { InventoryUnit };

/** `booked`: agreements of one year. `estimate`: the developer's filed figure for the rest. */
export type RateKind = 'booked' | 'estimate';

export interface FiledRate {
  unitKind: UnitKind;
  kind: RateKind;
  /** The year of the agreement; null for an estimate. */
  year: number | null;
  units: number;
  /** The middle value per sq ft of carpet area. */
  midPerSqftInr: number;
}

/** Which wing and floor a unit number states. GujRERA has no field for either. */
export function placeOf(number: string): { wing: string | null; floor: string | null } {
  const clean = number
    .toUpperCase()
    .replace(/\s*-\s*/g, '-')
    .trim()
    // A home over two floors, "T1-2102-T1-2202", counts on the lower one.
    .replace(/^(.*\d{3,4})-[A-Z]{1,2}\d?-\d{3,4}$/, '$1');
  if (/^SHOP/.test(clean)) return { wing: null, floor: null };
  if (/^GF-?\d*$/.test(clean)) return { wing: null, floor: 'GF' };
  // "FF-07" is the first floor's unit 7, beside "GF-07".
  if (/^FF-?\d+$/.test(clean)) return { wing: null, floor: '1' };
  // "PO1-02A": a podium numbering, neither a tower nor a floor we can name.
  if (/^PO\d+-/.test(clean)) return { wing: null, floor: null };
  // "04S1": a studio on floor 4.
  const studio = /^(\d{2})S\d[A-Z]?$/.exec(clean);
  if (studio) return { wing: null, floor: String(Number(studio[1])) };
  // "2F-20": the floor written out.
  const written = /^(\d{1,2})F-\d+$/.exec(clean);
  if (written) return { wing: null, floor: String(Number(written[1])) };
  // "B-0513", "T1-201", "A1-204" and "A1001".
  const dashed = /^([A-Z]{1,2}\d?)-(.+)$/.exec(clean);
  const joined = /^([A-Z])(\d{3,4})$/.exec(clean);
  const wing = dashed?.[1] ?? joined?.[1] ?? null;
  // "604B" and "2212-A": a letter after the number divides one unit.
  const rest = (dashed?.[2] ?? joined?.[2] ?? clean).replace(/(?<=\d{3})-?[A-Z]$/, '');
  const floor = floorOf(rest);
  return { wing, floor: floor === '0' ? 'GF' : floor };
}

const object = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const words = (v: unknown, max: number) =>
  String(v ?? '')
    .trim()
    .slice(0, max);

/**
 * The unit rows of a filing. `skipped` counts rows with no number or no believable area;
 * `savedOn` is the day the form itself states; `valuesHidden` says the rows came from the list
 * that shows no values.
 */
export function rowsOf(
  form: unknown,
  now = new Date(),
): { rows: FiledRow[]; skipped: number; savedOn: string | null; valuesHidden: boolean } {
  const rows: FiledRow[] = [];
  const seen = new Set<string>();
  let skipped = 0;
  for (const entry of list(object(object(form).data).formThreeAList)) {
    const row = object(entry);
    const block = words(row.blockName, 80);
    const number = words(row.flatNo, 40);
    const carpetSqm = Number(row.carpetArea);
    if (!number || !(carpetSqm >= 1 && carpetSqm <= 5000)) {
      skipped++;
      continue;
    }
    const key = `${block}|${number}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const status = words(row.status, 20).toUpperCase();
    const value = Number(row.unitConsideration);
    const agreed = DAY.exec(words(row.dateOfAgrrement, 40))?.[0];
    const year = Number(agreed?.slice(0, 4));
    const balconySqm = balconySqmOf(row.areaofExBalcony);
    rows.push({
      ...(balconySqm === null ? {} : { balconySqm }),
      block,
      number,
      usage: words(row.usage, 40),
      carpetSqm,
      booked: status === 'BOOKED' ? true : status === 'UNBOOKED' ? false : null,
      valueInr: value > 0 && Number.isFinite(value) ? value : null,
      agreementOn: agreed && year >= 2010 && year <= now.getFullYear() ? agreed : null,
    });
  }
  const saved = DAY.exec(words(object(object(form).data).submissionOn, 40))?.[0] ?? null;
  return { rows, skipped, savedOn: saved, valuesHidden: object(form).valuesHidden === true };
}

/** "1033" read as part 1 of the tower, floor 3, home 3: how some developers number. */
function middleFloorOf(number: string): string | null {
  const digits = /\d{4,6}$/.exec(number.trim())?.[0];
  const floor = digits ? Number(digits.slice(-3, -1)) : 0;
  return floor ? String(floor) : null;
}

/** A building's floors follow on from each other: a reading that jumps about is the wrong one. */
function follows(floors: (string | null)[], top: number): boolean {
  const levels = [...new Set(floors.flatMap((f) => (f ? [floorLevel(f)] : [])))].sort(
    (a, b) => a - b,
  );
  return (
    levels.length > 0 &&
    levels.at(-1)! <= top &&
    levels.every((level, i) => !i || level - levels[i - 1]! <= 3.5)
  );
}

/**
 * The units without their values. `maxFloors` is the building's filed floor count. A tower whose
 * numbers claim floors well past it is numbered some other way, so none of its floors are kept.
 */
export function unitsOf(
  rows: FiledRow[],
  projectType: ProjectType,
  maxFloors: number | null,
): InventoryUnit[] {
  let units = rows.flatMap((row): InventoryUnit[] => {
    const unitKind = kindOf(row.usage, projectType);
    if (!unitKind) return [];
    return [
      {
        block: row.block,
        number: row.number,
        ...placeOf(row.number),
        unitKind,
        carpetSqft: Math.round(row.carpetSqm * SQFT_PER_SQM),
        ...(row.balconySqm == null ? {} : { balconySqft: sqftOf(row.balconySqm) }),
        booked: row.booked,
      },
    ];
  });
  const top = maxFloors ? maxFloors + 3 : TALLEST;
  // Where the usual reading jumps about and the other runs floor after floor, take the other.
  const other = units.map((u) => middleFloorOf(u.number));
  if (
    !follows(
      units.map((u) => u.floor),
      top,
    ) &&
    other.filter(Boolean).length >= units.length * 0.9 &&
    new Set(other).size >= 5 &&
    follows(other, top)
  ) {
    units = units.map((u, i) => ({ ...u, floor: other[i]! }));
  }
  const tower = (u: InventoryUnit) => `${u.block}|${u.wing ?? ''}`;
  const unreadable = new Set(units.filter((u) => u.floor && floorLevel(u.floor) > top).map(tower));
  return units.map((u) => (unreadable.has(tower(u)) ? { ...u, floor: null } : u));
}

const middle = (sorted: number[]) => {
  const half = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[half]! : (sorted[half - 1]! + sorted[half]!) / 2;
};

/**
 * The group figures of a filing sent on `filedOn`. Groups smaller than `MIN_GROUP` are left out,
 * as are units filed as "Other" (not plainly a home, office or shop) and agreements dated after
 * the filing that lists them.
 */
export function ratesOf(rows: FiledRow[], projectType: ProjectType, filedOn: string): FiledRate[] {
  const groups = new Map<string, Omit<FiledRate, 'units' | 'midPerSqftInr'> & { per: number[] }>();
  for (const row of rows) {
    if (row.valueInr === null || row.booked === null || /^other/i.test(row.usage)) continue;
    if (row.booked && (!row.agreementOn || row.agreementOn > filedOn)) continue;
    // Never null here: units filed as "Other" were passed over above.
    const unitKind = kindOf(row.usage, projectType)!;
    const kind: RateKind = row.booked ? 'booked' : 'estimate';
    const year = row.booked ? Number(row.agreementOn!.slice(0, 4)) : null;
    const key = `${unitKind}|${kind}|${year}`;
    const group = groups.get(key) ?? { unitKind, kind, year, per: [] };
    group.per.push(row.valueInr / (row.carpetSqm * SQFT_PER_SQM));
    groups.set(key, group);
  }
  return [...groups.values()]
    .filter((g) => g.per.length >= MIN_GROUP)
    .map(({ per, ...group }) => ({
      ...group,
      units: per.length,
      midPerSqftInr: Math.round(middle(per.sort((a, b) => a - b))),
    }))
    .sort(
      (a, b) =>
        a.unitKind.localeCompare(b.unitKind) ||
        a.kind.localeCompare(b.kind) ||
        (a.year ?? 0) - (b.year ?? 0),
    );
}

export interface ReadingCounts {
  filedOn: string;
  units: number;
  booked: number;
}

/** Why a new reading should wait for a person rather than replace what the site shows. */
export function doubtsAbout(
  before: ReadingCounts | null,
  after: ReadingCounts & { skipped: number; savedOn?: string | null },
): string[] {
  if (!after.units) return ['It lists no units.'];
  const doubts: string[] = [];
  const lead = after.savedOn ? daysBetween(after.savedOn, after.filedOn) : 0;
  if (lead < 0 || lead > FORM_LEAD_DAYS) {
    doubts.push(`Its unit form is dated ${after.savedOn}, the return ${after.filedOn}.`);
  }
  if (after.skipped > (after.units + after.skipped) * 0.05) {
    doubts.push(`${after.skipped} of its rows could not be read.`);
  }
  if (!before) return doubts;
  const much = (of: number) => Math.max(5, of * 0.1);
  if (Math.abs(after.units - before.units) > much(before.units)) {
    doubts.push(`Units changed from ${before.units} to ${after.units}.`);
  }
  if (before.booked - after.booked > much(before.units)) {
    doubts.push(`Booked units fell from ${before.booked} to ${after.booked}.`);
  }
  if (after.filedOn < before.filedOn) doubts.push('It was filed before the one on the site.');
  return doubts;
}

export interface LatestFiling {
  formOneId: string;
  formThreeId: string;
  filedOn: string;
  periodEndsOn: string | null;
  quarter: string | null;
}

export interface InventorySource {
  /** The newest filing of a project, or null when it has sent none. */
  latest(externalId: string, now?: Date): Promise<LatestFiling | null>;
  /** The filing's unit form, as `rowsOf` reads it. */
  form(filing: LatestFiling): Promise<unknown>;
}

export function createInventorySource(
  call: (path: string, body?: unknown) => Promise<unknown> = gujreraCall,
  delayMs = 300,
): InventorySource {
  const ask = async (path: string, body?: unknown) => {
    if (delayMs) await new Promise((done) => setTimeout(done, delayMs));
    return call(path, body);
  };
  /**
   * GujRERA answers 500 for some filings' whole form while each block's unit list still opens.
   * That list shows no values, so such a filing gives units but no figures.
   */
  const byBlock = async ({ formOneId, formThreeId }: LatestFiling) => {
    const form = object(await ask(`/formone/public/getfrom-one-byformone-id/${formOneId}`));
    const rows: unknown[] = [];
    for (const { name } of blocksOf(form.data)) {
      const body = object(
        await ask('/formthree/public/get-inv-details-for-view', {
          blockName: name,
          formThreeId: Number(formThreeId),
        }),
      );
      for (const entry of list(body.data)) {
        const row = object(entry);
        rows.push({
          blockName: row.blockName ?? name,
          flatNo: row.flatNo,
          usage: row.usage,
          carpetArea: row.carpetArea,
          areaofExBalcony: row.areaofExBalcony,
          status: row.status,
        });
      }
    }
    return { data: { formThreeAList: rows }, valuesHidden: true };
  };
  return {
    async latest(externalId, now = new Date()) {
      if (!/^\d{1,12}$/.test(externalId)) return null;
      const latest = object(
        object(await ask(`/quarter/public/get-qtr-form-details/${externalId}`)).data,
      );
      const formOneId = String(latest.formOneId ?? '');
      const formThreeId = String(latest.formThreeId ?? '');
      if (!/^\d{1,12}$/.test(formThreeId)) return null;
      const quarters = object(await ask(`/quarter/public/getprojectqtrs/${externalId}`)).data;
      const filing = lastFiling(quarters, now);
      return filing
        ? {
            formOneId,
            formThreeId,
            filedOn: filing.filedOn,
            periodEndsOn: filing.periodEndsOn,
            quarter: filing.quarter,
          }
        : null;
    },
    async form(filing) {
      try {
        return await ask(`/formthree/public/getform-three-byid/${filing.formThreeId}`);
      } catch (cause) {
        const rebuilt = await byBlock(filing);
        if (!rebuilt.data.formThreeAList.length) throw cause;
        return rebuilt;
      }
    },
  };
}
