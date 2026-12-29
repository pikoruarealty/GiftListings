/**
 * What GujRERA can add to a project: only what is empty is filled, and nothing typed by hand is
 * changed. Money and people are never part of it.
 */
import type { ProjectFacts } from '@/lib/config/project-facts';
import type { FloorRun } from '@/lib/floors';
import type { ProjectType, UnitKind } from '@/data/types';
import {
  acresOf,
  amenitiesOf,
  factsOf,
  floorRunsOf,
  kindOf,
  unitTypesOf,
  type DraftUnitType,
} from './draft';
import { boundaryCentre } from './gujrera';
import { towerCountOfBlocks } from './towers';
import type { RegulatorRecord } from './types';
import type { ListedUnit } from './unit-list';

const SQFT_PER_SQM = 10.7639;

export interface ReraRead {
  record: RegulatorRecord;
  /** Empty when the unit list could not be read. */
  units: ListedUnit[];
}

export interface TowerFill {
  name: string;
  floors: number | null;
  unitsTotal: number | null;
  unitsAvailable: number | null;
  constructionStatus: 'not_started' | 'under_construction' | 'completed';
  progressPct: number | null;
  expectedCompletion: string | null;
}

/** The project as it stands: the fields this can fill, and what names them. */
export interface Current {
  blockNo: number;
  projectType: ProjectType;
  stage: string;
  totalUnits: number | null;
  possessionDate: string | null;
  landAreaAcres: number | null;
  addressText: string | null;
  footprint: string | null;
  lat: number | null;
  lng: number | null;
  regZone: string;
  facts: ProjectFacts;
  units: {
    id: string;
    unitKind: UnitKind;
    carpetAreaSqft: number | null;
    unitsTotal: number | null;
    unitsAvailable: number | null;
  }[];
  floorGroups: number;
  towers: (TowerFill & { id: string })[];
}

export interface Filling {
  project: Partial<{
    totalUnits: number;
    possessionDate: string;
    landAreaAcres: number;
    addressText: string;
    footprint: string;
    lat: number;
    lng: number;
    boundary: { lat: number; lng: number }[];
    regZone: 'sez' | 'dta';
    regZoneConfidence: 'likely';
    regZoneEvidence: string;
    facts: ProjectFacts;
  }>;
  /** Unit types for a project with none. */
  newUnits: DraftUnitType[];
  unitCounts: { id: string; unitsTotal: number; unitsAvailable: number }[];
  floors: FloorRun[];
  /** `id` null: a new tower. */
  towers: (TowerFill & { id: string | null })[];
  amenities: string[];
  website: string | null;
  /** What was filled, in the admin's words. */
  filled: string[];
}

/** The plot an address names ("Plot No. 46K & 46L of Block 46"), only if it is on this block. */
export function plotOf(address: string | null, blockNo: number): string | null {
  const found =
    /(?:plot|building)s?\s*(?:no\.?)?[\s:.\-]*(\d{2}[A-Z]\d?(?:\s*(?:&|,|and)\s*(?:\d{2})?[A-Z]\d?(?![A-Z]))*)/i.exec(
      address ?? '',
    );
  if (!found?.[1]?.startsWith(String(blockNo))) return null;
  return found[1].toUpperCase().replace(/\s*(?:,|AND|&)\s*/g, ' & ');
}

/** A developer's own site as filed, or null for anything that is not a web address. */
export function websiteOf(value: string | null | undefined): string | null {
  const typed = value?.trim().replace(/\/+$/, '') ?? '';
  if (!/^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/[^\s@]*)?$/i.test(typed)) return null;
  return /^https?:/i.test(typed) ? typed : `https://${typed}`;
}

const nameKey = (name: string) =>
  name
    .toLowerCase()
    .replace(/\b(?:block|tower|wing|building)\b/g, '')
    .replace(/[^a-z0-9]/g, '');

/**
 * The towers the filed blocks describe. Only when there are several and each is one tower: a block
 * named "A+B+C", or a single block, would make the page count one tower where there are more.
 */
function towersOf(reads: ReraRead[], stage: string): TowerFill[] {
  const towers = reads.flatMap(({ record, units }) =>
    (record.details?.filing.blocks ?? []).map((block): TowerFill => {
      const held = units.filter((u) => u.block.toLowerCase() === block.name.toLowerCase()).length;
      const done = block.progressPercent;
      return {
        name: block.name,
        floors: block.floors,
        unitsTotal: held || null,
        // "Not booked" is not "for sale": availability is PIKORUA's to say.
        unitsAvailable: null,
        constructionStatus:
          (done ?? 0) >= 100 || (done === null && stage === 'ready_to_move')
            ? 'completed'
            : done === 0
              ? 'not_started'
              : 'under_construction',
        progressPct: done,
        expectedCompletion: record.completionDate,
      };
    }),
  );
  const names = towers.map((t) => t.name);
  const one =
    towers.length > 1 &&
    towerCountOfBlocks(names) === towers.length &&
    new Set(names.map(nameKey)).size === towers.length;
  return one ? towers : [];
}

export function fillingOf(current: Current, reads: ReraRead[]): Filling {
  const out: Filling = {
    project: {},
    newUnits: [],
    unitCounts: [],
    floors: [],
    towers: [],
    amenities: [],
    website: null,
    filled: [],
  };
  const { project, filled } = out;
  const records = reads.map((r) => r.record);
  const first = <T>(pick: (r: RegulatorRecord) => T | null | undefined): T | null => {
    for (const record of records) {
      const found = pick(record);
      if (found !== null && found !== undefined && found !== '') return found;
    }
    return null;
  };

  if (current.totalUnits === null && records.every((r) => r.totalUnits)) {
    project.totalUnits = records.reduce((sum, r) => sum + r.totalUnits!, 0);
    filled.push('total units');
  }
  // No launch date: GujRERA states when work starts, not when sales opened (user, 2026-12-29).
  const due = records
    .flatMap((r) => r.completionDate ?? [])
    .sort()
    .at(-1);
  if (!current.possessionDate && due) {
    project.possessionDate = due;
    filled.push('possession date');
  }
  // Phases are often filed on one plot: two areas added up would count it twice.
  const acres = records.length === 1 ? acresOf(records[0]!.landAreaSqm) : null;
  if (current.landAreaAcres === null && acres) {
    project.landAreaAcres = acres;
    filled.push('land area');
  }
  const address = first((r) => r.address);
  if (!current.addressText && address) {
    project.addressText = address;
    filled.push('address');
  }
  const plot = first((r) => plotOf(r.address, current.blockNo));
  if (!current.footprint && plot) {
    project.footprint = plot;
    filled.push('plot');
  }
  const boundary = first((r) => (r.details?.boundary.length ? r.details.boundary : null));
  const centre = boundary ? boundaryCentre(boundary) : null;
  if (current.lat === null && current.lng === null && centre) {
    Object.assign(project, { lat: centre.lat, lng: centre.lng, boundary });
    filled.push('map position');
  }
  if (current.regZone === 'unknown') {
    // By the block, so marked "likely" until someone checks it on the master plan.
    Object.assign(project, {
      regZone: current.blockNo >= 30 ? 'dta' : 'sez',
      regZoneConfidence: 'likely',
      regZoneEvidence: 'From the block number (GIFTCL master plan).',
    });
    filled.push('zone (likely)');
  }

  const stated = records.reduce<ProjectFacts>(
    (all, record) => ({ ...factsOf(record, current.projectType), ...all }),
    {},
  );
  const missing = Object.entries(stated).filter(([key]) => !(key in current.facts));
  if (missing.length) {
    project.facts = { ...stated, ...current.facts };
    filled.push(...missing.map(([key]) => key.replaceAll('_', ' ')));
  }

  const units = reads.flatMap((r) => r.units);
  if (!current.units.length) {
    out.newUnits = unitTypesOf(units, current.projectType);
    if (out.newUnits.length) filled.push('unit types');
  } else if (units.length) {
    for (const type of current.units) {
      if (type.unitsTotal !== null) continue;
      // Only where the size matches to the square foot: a near size may be another home.
      const same = units.filter(
        (u) =>
          kindOf(u.usage, current.projectType) === type.unitKind &&
          Math.round(u.carpetSqm * SQFT_PER_SQM) === type.carpetAreaSqft,
      );
      if (!same.length) continue;
      out.unitCounts.push({
        id: type.id,
        unitsTotal: same.length,
        unitsAvailable: type.unitsAvailable ?? same.filter((u) => u.booked === false).length,
      });
    }
    if (out.unitCounts.length) filled.push('unit counts');
  }
  if (!current.floorGroups) {
    out.floors = floorRunsOf(units, current.projectType);
    if (out.floors.length) filled.push('floor table');
  }

  const filedTowers = towersOf(reads, current.stage);
  if (!current.towers.length) {
    // A count already known settles it: blocks can also be wings, or a market beside the homes.
    const count = Number(project.facts?.towers ?? current.facts.towers) || filedTowers.length;
    out.towers =
      count === filedTowers.length ? filedTowers.map((tower) => ({ ...tower, id: null })) : [];
    if (out.towers.length) filled.push('towers');
  } else {
    for (const held of current.towers) {
      const match = filedTowers.find((t) => nameKey(t.name) === nameKey(held.name));
      if (!match) continue;
      const gaps = ['floors', 'unitsTotal', 'progressPct', 'expectedCompletion'] as const;
      if (!gaps.some((key) => held[key] === null && match[key] !== null)) continue;
      // Only a tower's own fields: the row also carries what must not be written back.
      out.towers.push({
        id: held.id,
        name: held.name,
        floors: held.floors ?? match.floors,
        unitsTotal: held.unitsTotal ?? match.unitsTotal,
        unitsAvailable: held.unitsAvailable,
        constructionStatus: held.constructionStatus,
        progressPct: held.progressPct ?? match.progressPct,
        expectedCompletion: held.expectedCompletion ?? match.expectedCompletion,
      });
    }
    if (out.towers.length) filled.push('tower details');
  }

  out.amenities = [...new Set(records.flatMap(amenitiesOf))];
  if (records.some((r) => r.coveredParkingSlots)) out.amenities.push('Covered parking');
  out.website = websiteOf(first((r) => r.details?.promoterWebsite));

  return out;
}
