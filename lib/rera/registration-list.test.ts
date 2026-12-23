import { describe, expect, it } from 'vitest';
import {
  normalizeRegistrationNumber,
  projectFigures,
  readRegistrations,
  registrationFromRecord,
  registrationOfNumber,
  type ReraRegistration,
} from './registration-list';
import { buildReraSnapshot, reraSnapshotProblem } from './snapshot';
import type { RegulatorDetails, RegulatorRecord } from './types';

const PHASE_5 =
  'PR/GJ/GANDHINAGAR/GANDHINAGAR/Ahmedabad Urban Development Authority/RAA00268/A1R/EX1/240726/300627';
const PHASE_8 =
  'PR/GJ/AHMEDABAD/GANDHINAGAR/Ahmedabad Urban Development Authority/RAA06343/A1R/EX1/100726/300627';

const details = (totalUnits: number): RegulatorDetails => ({
  version: 1,
  layoutLandAreaSqm: 174438.93,
  openAreaSqm: null,
  coveredAreaSqm: null,
  coveredParkingAreaSqm: null,
  filing: {
    quarter: null,
    periodEndsOn: null,
    source: null,
    progressPercent: null,
    blocks: [],
  },
  inventory: {
    totalUnits,
    bookedUnits: null,
    availableUnits: null,
    asOn: null,
  },
  filings: null,
  planPassingAuthority: null,
  registeredOn: null,
  architects: [],
  engineers: [],
  contractors: [],
  boundary: [],
  centre: null,
});

const record = (
  number: string,
  name: string,
  totalUnits: number,
  completionDate: string,
): RegulatorRecord =>
  ({
    regulatorCode: 'gujrera',
    registrationNumber: number,
    projectName: name,
    landAreaSqm: 174438.93,
    constructionProgressPercent: 75.34,
    completionDate,
    carpetGroups: [
      {
        block: 'D',
        carpetAreaSqm: 313.53,
        flatCount: 2,
        firstFlat: 'D-12',
        lastFlat: 'D-12A',
        flats: ['D-12', 'D-12A'],
      },
    ],
    details: details(totalUnits),
  }) as unknown as RegulatorRecord;

describe('normalizeRegistrationNumber', () => {
  it('stores one spelling: trimmed, single spaces, upper case', () => {
    expect(normalizeRegistrationNumber('  pr/gj/a  b/raa1 ')).toBe('PR/GJ/A B/RAA1');
  });
});

describe('registrationFromRecord', () => {
  it("takes the registration's own name, land, progress, date and facts", () => {
    const registration = registrationFromRecord(
      record(PHASE_8, 'The North Park ( Phase 8 )', 33, '2027-10-30'),
    );
    expect(registration).toMatchObject({
      registrationNumber: PHASE_8.toUpperCase(),
      phaseLabel: 'The North Park ( Phase 8 )',
      landAreaSqft: 1877645.02,
      progressPercent: 75.34,
      completionDate: '2027-10-30',
    });
    expect(reraSnapshotProblem(registration.snapshot)).toBeNull();
  });

  it("keeps each group's flat numbers, so a unit type's homes can be found", () => {
    const snapshot = buildReraSnapshot(record(PHASE_8, 'Phase 8', 33, '2027-10-30'));
    expect(snapshot?.carpetGroups[0].flats).toEqual(['D-12', 'D-12A']);
  });
});

describe('readRegistrations', () => {
  const good = () => [
    registrationFromRecord(record(PHASE_5, 'Phase 5', 38, '2027-10-30')),
    registrationOfNumber(PHASE_8),
  ];

  it('accepts a list in order, and an empty one', () => {
    const read = readRegistrations(good());
    expect(read.ok && read.value.map((r) => r.phaseLabel)).toEqual(['Phase 5', null]);
    expect(readRegistrations([])).toEqual({ ok: true, value: [] });
  });

  it('refuses a number listed twice, in any spelling', () => {
    const read = readRegistrations([
      registrationOfNumber(PHASE_8),
      {
        ...registrationOfNumber(PHASE_8),
        registrationNumber: PHASE_8.toLowerCase(),
      },
    ]);
    expect(read).toEqual({
      ok: false,
      problem: expect.stringMatching(/twice/),
    });
  });

  it('refuses what is not a registration', () => {
    expect(readRegistrations('x').ok).toBe(false);
    expect(readRegistrations([{ registrationNumber: ' ' }]).ok).toBe(false);
    expect(readRegistrations([{ ...good()[0], progressPercent: 101 }]).ok).toBe(false);
    expect(readRegistrations([{ ...good()[0], landAreaSqft: 0 }]).ok).toBe(false);
    expect(readRegistrations([{ ...good()[0], completionDate: '30/10/2027' }]).ok).toBe(false);
    expect(
      readRegistrations([{ ...good()[0], snapshot: { ...good()[0].snapshot, price: 1 } }]).ok,
    ).toBe(false);
  });
});

describe('projectFigures', () => {
  const phase = (
    landAreaSqft: number | null,
    units: number | null,
    completionDate: string | null,
  ): ReraRegistration => ({
    ...registrationOfNumber(`PR/GJ/X/${landAreaSqft}/${completionDate}`),
    landAreaSqft,
    completionDate,
    snapshot:
      units === null
        ? null
        : (buildReraSnapshot(record(PHASE_5, 'p', units, '2027-10-30')) ?? null),
  });

  it('shows a land area every registration shares once, never added up', () => {
    const figures = projectFigures([
      phase(1877645.02, 42, '2027-10-30'),
      phase(1877645.02, 38, '2027-10-30'),
      phase(1877645.02, 33, '2027-10-30'),
    ]);
    expect(figures).toEqual({
      landAreaSqft: 1877645.02,
      landDiffers: false,
      registeredUnits: 113,
      latestCompletionDate: '2027-10-30',
    });
  });

  it('gives no project land when the registrations differ', () => {
    const figures = projectFigures([phase(1000, 10, '2026-03-31'), phase(2000, 20, '2027-12-31')]);
    expect(figures.landAreaSqft).toBeNull();
    expect(figures.landDiffers).toBe(true);
    expect(figures.latestCompletionDate).toBe('2027-12-31');
  });

  it("states no registered total when one registration's count is unknown", () => {
    expect(
      projectFigures([phase(1000, 10, null), phase(1000, null, null)]).registeredUnits,
    ).toBeNull();
    expect(projectFigures([]).registeredUnits).toBeNull();
  });
});
