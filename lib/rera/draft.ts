/** Turns a GujRERA record and its unit list into what a draft project needs. */
import type { ProjectType, UnitKind } from '@/data/types';
import { cleanFacts, type ProjectFacts } from '@/lib/config/project-facts';
import { formatInteger } from '@/lib/format';
import { groupFloors, type FloorRun } from '@/lib/floors';
import { floorLevel } from './floor';
import type { RegulatorRecord } from './types';
import type { ListedUnit } from './unit-list';

const SQFT_PER_SQM = 10.7639;
const SQM_PER_ACRE = 4046.8564;

export interface DraftUnitType {
  unitKind: UnitKind;
  label: string;
  carpetAreaSqft: number;
  carpetAreaMaxSqft: number | null;
  unitsTotal: number;
  unitsAvailable: number;
}

export function projectTypeOf(text: string | null): ProjectType {
  if (/mix/i.test(text ?? '') || (/resid/i.test(text ?? '') && /commer/i.test(text ?? ''))) {
    return 'mixed';
  }
  return /commer|office|retail/i.test(text ?? '') ? 'commercial' : 'residential';
}

/** The two-digit block from an address: "Block 41", "Block No.41G", or a plot such as "56C". */
export function blockNoOf(address: string | null): number | null {
  const found =
    /block[\s:.\-]*(?:no\.?)?[\s:.\-]*(\d{2})(?!\d)/i.exec(address ?? '') ??
    /(?:plot|building)s?\s*(?:no\.?)?\s*-?\s*(\d{2})\s*-?\s*[A-Z]\b/i.exec(address ?? '');
  return found ? Number(found[1]) : null;
}

/**
 * What a filed unit is, by the use GujRERA states. Null in a mixed project for a unit filed as
 * "Other": it may be a school or a common hall (Prana, Janaadhar Mangala), and counted as a home it
 * would put a 23,000 sq ft "home" on the site.
 */
export function kindOf(usage: string, projectType: ProjectType): UnitKind | null {
  if (/shop|retail|showroom/i.test(usage)) return 'retail_showroom';
  if (/office|commercial/i.test(usage)) return 'office';
  if (/resid|flat|apartment|dwelling/i.test(usage)) return 'apartment';
  if (projectType === 'mixed' && /^other/i.test(usage)) return null;
  return projectType === 'commercial' ? 'office' : 'apartment';
}

/** "401" is on floor 4, "12A03" on 12A, and a number of one or two digits on the ground. */
export function floorOf(number: string): string | null {
  const flat = number.replace(/^[A-Z]+\d?\s*-\s*/i, '').trim();
  // A level between two floors, written apart from its unit: "2p1-01".
  const between = /^(\d{1,2}P\d)\s*-\s*\d{1,2}$/i.exec(flat);
  if (between) return between[1]!.toUpperCase();
  if (/^\d{1,2}$/.test(flat)) return 'GF';
  const found = /^0*(\d{1,2}A?)\d{2}$/i.exec(flat);
  return found ? found[1]!.toUpperCase() : null;
}

const sqft = (unit: ListedUnit) => Math.round(unit.carpetSqm * SQFT_PER_SQM);

/**
 * Homes are listed by size (GujRERA does not say how many bedrooms: that is filled in by hand);
 * shops and offices as one type each with the range of their sizes.
 */
export function unitTypesOf(units: ListedUnit[], projectType: ProjectType): DraftUnitType[] {
  const groups = new Map<string, { unitKind: UnitKind; units: ListedUnit[] }>();
  for (const unit of units) {
    const unitKind = kindOf(unit.usage, projectType);
    if (!unitKind) continue;
    const key = unitKind === 'apartment' ? `${unitKind}:${sqft(unit)}` : unitKind;
    const group = groups.get(key) ?? { unitKind, units: [] };
    group.units.push(unit);
    groups.set(key, group);
  }
  return [...groups.values()]
    .map(({ unitKind, units: held }) => {
      const sizes = held.map(sqft);
      const [min, max] = [Math.min(...sizes), Math.max(...sizes)];
      const label =
        unitKind === 'apartment' ? 'Apartment' : unitKind === 'office' ? 'Office' : 'Shop';
      return {
        unitKind,
        label,
        carpetAreaSqft: min,
        carpetAreaMaxSqft: max > min ? max : null,
        unitsTotal: held.length,
        unitsAvailable: held.filter((u) => u.booked === false).length,
      };
    })
    .sort((a, b) => a.carpetAreaSqft - b.carpetAreaSqft);
}

/** The floor table of shops and offices; empty when the unit numbers do not say their floor. */
export function floorRunsOf(units: ListedUnit[], projectType: ProjectType): FloorRun[] {
  const floors = new Map<string, { use: UnitKind; carpetSqft: number }[]>();
  for (const unit of units) {
    const use = kindOf(unit.usage, projectType);
    if (!use || use === 'apartment') continue;
    const floor = floorOf(unit.number);
    if (!floor) return [];
    floors.set(floor, [...(floors.get(floor) ?? []), { use, carpetSqft: sqft(unit) }]);
  }
  return groupFloors(
    [...floors.entries()]
      .sort(([a], [b]) => floorLevel(a) - floorLevel(b))
      .map(([floor, held]) => ({ floor, units: held })),
  );
}

export const acresOf = (sqm: number | null) =>
  sqm ? Math.round((sqm / SQM_PER_ACRE) * 100) / 100 : null;

const AMENITY_NAMES: Record<string, string> = {
  swimming_pool: 'Swimming pool',
  landscaped_garden: 'Landscaped garden',
};

/** The facilities the registration itself declares, by their name on this site. */
export const amenitiesOf = (record: Pick<RegulatorRecord, 'declaredAmenityKeys'>) =>
  record.declaredAmenityKeys.flatMap((key) => AMENITY_NAMES[key] ?? []);

/**
 * The building facts GujRERA states, for the property's type. The quarterly filing's floor count is
 * used, never one worked out from flat numbers, which many registrations number some other way.
 */
export function factsOf(record: RegulatorRecord, type: ProjectType): ProjectFacts {
  const details = record.details;
  const blocks = details?.filing.blocks ?? [];
  const floors = Math.max(0, ...blocks.map((b) => b.floors ?? 0));
  const lifts = blocks.map((b) => b.lifts);
  // One block often stands for a whole project of several towers, so a count of one says nothing.
  const towers = details?.towerCount ?? 0;
  // Flats per floor only where the numbering plainly reads: about as many floors as were filed,
  // and every tower agreeing.
  const counted = details?.towers ?? [];
  const reads =
    floors > 0 &&
    counted.length > 0 &&
    counted.every(
      (t) => t.floors >= floors * 0.75 && t.unitsPerFloor === counted[0]!.unitsPerFloor,
    );
  return cleanFacts(
    {
      towers: towers > 1 ? towers : null,
      floors: floors || null,
      lifts:
        lifts.length && lifts.every((n) => n != null && n > 0)
          ? lifts.reduce<number>((sum, n) => sum + n!, 0)
          : null,
      parking: record.coveredParkingSlots
        ? `${formatInteger(record.coveredParkingSlots)} covered spaces`
        : null,
      // Only for a building of homes: shops and offices would skew the count.
      homes_per_floor: type === 'residential' && reads ? counted[0]!.unitsPerFloor : null,
    },
    type,
  );
}
