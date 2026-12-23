import { areaToSqft } from '@/lib/units/measurements';
import { buildReraSnapshot, reraSnapshotProblem, type ReraSnapshot } from './snapshot';
import type { RegulatorParty, RegulatorRecord } from './types';

/**
 * One RERA registration a property is sold under (schema v40), as the submission
 * field `property.rera_registrations` holds it and the publish transaction writes
 * it. Most properties have one; The North Park has five, one per phase. Every
 * figure is this registration's own: none is added up or averaged across a
 * property's registrations here.
 */
export interface ReraRegistration {
  /** As the regulator prints it, upper case with single spaces. */
  registrationNumber: string;
  /** The regulator's own name for it ("North Park (Phase-5)"). */
  phaseLabel: string | null;
  landAreaSqft: number | null;
  progressPercent: number | null;
  /** ISO date (YYYY-MM-DD). */
  completionDate: string | null;
  snapshot: ReraSnapshot | null;
}

export const REGISTRATIONS_FIELD_KEY = 'property.rera_registrations';

/** The one spelling a registration number is stored and compared in. */
export const normalizeRegistrationNumber = (value: string): string =>
  value.trim().replace(/\s+/g, ' ').toUpperCase();

/** A registration known only by its number, as a brochure or an admin gives it. */
export const registrationOfNumber = (number: string): ReraRegistration => ({
  registrationNumber: normalizeRegistrationNumber(number),
  phaseLabel: null,
  landAreaSqft: null,
  progressPercent: null,
  completionDate: null,
  snapshot: null,
});

/** What a fetched record states about its own registration. */
export const registrationFromRecord = (record: RegulatorRecord): ReraRegistration => ({
  registrationNumber: normalizeRegistrationNumber(record.registrationNumber),
  phaseLabel: record.projectName?.trim() || null,
  landAreaSqft:
    record.landAreaSqm === null
      ? null
      : Math.round(areaToSqft(record.landAreaSqm, 'sqm') * 100) / 100,
  progressPercent: record.constructionProgressPercent,
  completionDate: record.completionDate,
  snapshot: buildReraSnapshot(record),
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Reads a `property.rera_registrations` value, or returns the reason it is not
 * one. An empty list is allowed: an edit can take every registration off.
 */
export const readRegistrations = (
  value: unknown,
): { ok: true; value: ReraRegistration[] } | { ok: false; problem: string } => {
  if (!Array.isArray(value)) return { ok: false, problem: 'must be a list' };
  const seen = new Set<string>();
  const list: ReraRegistration[] = [];
  for (const [index, item] of value.entries()) {
    const at = `item ${index + 1}`;
    if (!isRecord(item)) return { ok: false, problem: `${at} is not an object` };
    if (typeof item.registrationNumber !== 'string' || item.registrationNumber.trim() === '') {
      return { ok: false, problem: `${at} has no registration number` };
    }
    const registrationNumber = normalizeRegistrationNumber(item.registrationNumber);
    if (seen.has(registrationNumber)) {
      return { ok: false, problem: `lists ${registrationNumber} twice` };
    }
    seen.add(registrationNumber);
    const text = (key: string): string | null | undefined => {
      const raw = item[key];
      if (raw === undefined || raw === null) return null;
      return typeof raw === 'string' && raw.trim() !== '' ? raw.trim() : undefined;
    };
    const number = (key: string, max: number): number | null | undefined => {
      const raw = item[key];
      if (raw === undefined || raw === null) return null;
      return typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 && raw <= max
        ? raw
        : undefined;
    };
    const phaseLabel = text('phaseLabel');
    if (phaseLabel === undefined) {
      return { ok: false, problem: `${at} has an empty phase name` };
    }
    const landAreaSqft = number('landAreaSqft', Number.MAX_SAFE_INTEGER);
    if (landAreaSqft === undefined || landAreaSqft === 0) {
      return { ok: false, problem: `${at} has a land area that is not a size` };
    }
    const progressPercent = number('progressPercent', 100);
    if (progressPercent === undefined) {
      return { ok: false, problem: `${at} has progress outside 0 to 100` };
    }
    const completionDate = text('completionDate');
    if (
      completionDate === undefined ||
      (completionDate !== null && !ISO_DATE.test(completionDate))
    ) {
      return {
        ok: false,
        problem: `${at} has a completion date that is not a date`,
      };
    }
    let snapshot: ReraSnapshot | null = null;
    if (item.snapshot !== undefined && item.snapshot !== null) {
      const problem = reraSnapshotProblem(item.snapshot);
      if (problem) return { ok: false, problem: `${at}'s RERA facts ${problem}` };
      snapshot = item.snapshot as ReraSnapshot;
    }
    list.push({
      registrationNumber,
      phaseLabel,
      landAreaSqft,
      progressPercent,
      completionDate,
      snapshot,
    });
  }
  return { ok: true, value: list };
};

/**
 * The figures a property's registrations state about the whole project (owner,
 * 2026-10-18). Land is shown once when every registration states the same figure
 * and never added up: The North Park's five each state the whole township's
 * land. Units RERA lists are added up, as "registered", beside the brochure's own
 * total and never instead of it. Progress is never averaged; possession is the
 * latest completion date.
 */
export interface ProjectReraFigures {
  /** Null when no registration states one, or when they differ. */
  landAreaSqft: number | null;
  /** True when registrations state different land areas; each is shown per phase. */
  landDiffers: boolean;
  /** The units the registrations list, added up; null when any one is unknown. */
  registeredUnits: number | null;
  latestCompletionDate: string | null;
}

export const projectFigures = (registrations: ReraRegistration[]): ProjectReraFigures => {
  const lands = registrations
    .map((registration) => registration.landAreaSqft)
    .filter((land): land is number => land !== null);
  const distinctLands = new Set(lands);
  const units = registrations.map(
    (registration) => registration.snapshot?.inventory?.totalUnits ?? null,
  );
  const dates = registrations
    .map((registration) => registration.completionDate)
    .filter((date): date is string => date !== null)
    .sort();
  return {
    landAreaSqft: distinctLands.size === 1 ? lands[0] : null,
    landDiffers: distinctLands.size > 1,
    registeredUnits:
      units.length === 0 || units.some((count) => count === null)
        ? null
        : (units as number[]).reduce((sum, count) => sum + count, 0),
    latestCompletionDate: dates.at(-1) ?? null,
  };
};

const agreedValue = <T>(values: T[]): T | null =>
  values.length > 0 && values.every((value) => JSON.stringify(value) === JSON.stringify(values[0]))
    ? values[0]
    : null;

const sumOrNull = (values: (number | null | undefined)[]): number | null =>
  values.length > 0 && values.every((value) => typeof value === 'number')
    ? (values as number[]).reduce((sum, value) => sum + value, 0)
    : null;

/**
 * The project's RERA facts across its registrations, for the rows that describe
 * the whole project (schema v40; owner, 2026-10-18). One snapshot is returned as
 * it is. Otherwise:
 *
 * - counts that add up honestly are added: units, booked and available, covered
 *   parking, filings listed and submitted;
 * - a figure every registration states alike is shown once (The North Park's five
 *   each state the whole township's land and open area), and a differing one is
 *   left out here, to be read per registration;
 * - carpet groups, blocks, towers and the team are put together, each group
 *   named for its registration;
 * - progress, the quarter, registration date, the page link and certificate are
 *   each registration's own and are never blended.
 */
export const mergeSnapshots = (registrations: ReraRegistration[]): ReraSnapshot | null => {
  const withFacts = registrations.filter(
    (
      registration,
    ): registration is ReraRegistration & {
      snapshot: ReraSnapshot;
    } => registration.snapshot !== null,
  );
  if (withFacts.length === 0) return null;
  if (withFacts.length === 1 && registrations.length === 1) {
    return withFacts[0].snapshot;
  }
  const snapshots = withFacts.map((registration) => registration.snapshot);
  const [first] = snapshots;
  const people = (pick: (snapshot: ReraSnapshot) => RegulatorParty[]) => {
    const seen = new Map<string, RegulatorParty>();
    for (const party of snapshots.flatMap(pick)) {
      if (!seen.has(party.name.toUpperCase())) {
        seen.set(party.name.toUpperCase(), party);
      }
    }
    return [...seen.values()];
  };
  const inventories = snapshots.map((snapshot) => snapshot.inventory);
  const ranges = snapshots
    .map((snapshot) => snapshot.carpetAreaRangeSqm)
    .filter((range): range is { min: number; max: number } => Boolean(range));
  const asOn = inventories
    .map((inventory) => inventory?.asOn ?? null)
    .filter((date): date is string => date !== null)
    .sort();
  const filings = snapshots.map((snapshot) => snapshot.filings);
  const towers = snapshots.map((snapshot) => snapshot.towers ?? null);
  return {
    ...first,
    layoutLandAreaSqm: agreedValue(snapshots.map((s) => s.layoutLandAreaSqm)),
    openAreaSqm: agreedValue(snapshots.map((s) => s.openAreaSqm)),
    coveredAreaSqm: agreedValue(snapshots.map((s) => s.coveredAreaSqm)),
    coveredParkingAreaSqm: agreedValue(snapshots.map((s) => s.coveredParkingAreaSqm)),
    coveredParkingSlots: sumOrNull(snapshots.map((s) => s.coveredParkingSlots)),
    carpetAreaRangeSqm:
      ranges.length === snapshots.length
        ? {
            min: Math.min(...ranges.map((range) => range.min)),
            max: Math.max(...ranges.map((range) => range.max)),
          }
        : null,
    filing: {
      quarter: null,
      periodEndsOn: null,
      source: null,
      progressPercent: null,
      blocks: snapshots.flatMap((snapshot) => snapshot.filing.blocks),
    },
    inventory: inventories.every((inventory) => inventory !== null)
      ? {
          totalUnits: sumOrNull(inventories.map((i) => i?.totalUnits)),
          bookedUnits: sumOrNull(inventories.map((i) => i?.bookedUnits)),
          availableUnits: sumOrNull(inventories.map((i) => i?.availableUnits)),
          // The oldest of them: the whole count is as current as that.
          asOn: asOn.length === inventories.length ? asOn[0] : null,
        }
      : null,
    filings: filings.every((filing) => filing !== null)
      ? {
          listed: filings.reduce((sum, f) => sum + (f?.listed ?? 0), 0),
          submitted: filings.reduce((sum, f) => sum + (f?.submitted ?? 0), 0),
        }
      : null,
    planPassingAuthority: agreedValue(snapshots.map((s) => s.planPassingAuthority)),
    registeredOn: null,
    architects: people((snapshot) => snapshot.architects),
    engineers: people((snapshot) => snapshot.engineers),
    contractors: people((snapshot) => snapshot.contractors),
    promoter: agreedValue(snapshots.map((s) => s.promoter ?? null)),
    towers: towers.every((list) => list !== null) ? towers.flatMap((list) => list ?? []) : null,
    towerCount: null,
    projectPageUrl: null,
    certificateUrl: null,
    carpetGroups: withFacts.flatMap((registration) =>
      registration.snapshot.carpetGroups.map((group) => ({
        ...group,
        phase: registration.phaseLabel ?? registration.registrationNumber,
      })),
    ),
  };
};
