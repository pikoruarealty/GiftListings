import { describe, expect, it } from 'vitest';
import { documentUrl } from './documents';
import { fillingOf, plotOf, websiteOf, type Current, type ReraRead } from './fill';
import type { RegulatorRecord } from './types';

const block = (name: string, progressPercent = 40) => ({
  name,
  progressPercent,
  floors: 20,
  lifts: 4,
  slabs: 22,
});

const read = (
  blocks = [block('A'), block('B')],
  over: Partial<RegulatorRecord> = {},
): ReraRead => ({
  record: {
    projectName: 'Test Towers',
    promoterName: 'Test Builders',
    registeredFrom: '2025-04-01',
    completionDate: '2029-12-31',
    address: 'Plot No. 46K & 46L of Block No.-46, GIFT City',
    totalUnits: 4,
    landAreaSqm: 4046.8564,
    coveredParkingSlots: 100,
    declaredAmenityKeys: ['swimming_pool'],
    details: {
      boundary: [],
      towers: [],
      towerCount: null,
      promoterWebsite: 'www.testbuilders.in/',
      filing: { blocks },
    },
    ...over,
  } as unknown as RegulatorRecord,
  units: [
    { block: 'A', number: '101', carpetSqm: 100, usage: 'Residential', booked: true },
    { block: 'A', number: '102', carpetSqm: 100, usage: 'Residential', booked: false },
    { block: 'B', number: '101', carpetSqm: 100, usage: 'Residential', booked: false },
  ],
});

const empty: Current = {
  blockNo: 46,
  projectType: 'residential',
  stage: 'under_construction',
  totalUnits: null,
  possessionDate: null,
  landAreaAcres: null,
  addressText: null,
  footprint: null,
  lat: null,
  lng: null,
  regZone: 'unknown',
  facts: {},
  units: [],
  floorGroups: 0,
  towers: [],
};

describe('fillingOf', () => {
  it('fills an empty project', () => {
    const out = fillingOf(empty, [read()]);
    expect(out.project).toMatchObject({
      totalUnits: 4,
      possessionDate: '2029-12-31',
      landAreaAcres: 1,
      footprint: '46K & 46L',
      regZone: 'dta',
      facts: { floors: '20', lifts: '8', parking: '100 covered spaces' },
    });
    expect(out.newUnits).toMatchObject([{ unitsTotal: 3, unitsAvailable: 2 }]);
    expect(out.amenities).toEqual(['Swimming pool', 'Covered parking']);
    expect(out.website).toBe('https://www.testbuilders.in');
    // A start of work is not a launch.
    expect(out.project).not.toHaveProperty('launchDate');
  });

  it('adds a tower a block, never saying how many are for sale', () => {
    expect(fillingOf(empty, [read()]).towers).toMatchObject([
      { id: null, name: 'A', floors: 20, unitsTotal: 2, unitsAvailable: null, progressPct: 40 },
      { id: null, name: 'B', unitsTotal: 1, constructionStatus: 'under_construction' },
    ]);
  });

  it('adds no tower where a block stands for several, or for the whole project', () => {
    expect(fillingOf(empty, [read([block('A+B+C'), block('D')])]).towers).toEqual([]);
    expect(fillingOf(empty, [read([block('Test Towers')])]).towers).toEqual([]);
  });

  it('adds no tower where the recorded count disagrees with the blocks', () => {
    expect(fillingOf({ ...empty, facts: { towers: '5' } }, [read()]).towers).toEqual([]);
    expect(fillingOf({ ...empty, facts: { towers: '2' } }, [read()]).towers).toHaveLength(2);
  });

  it('changes nothing already there', () => {
    const held: Current = {
      ...empty,
      totalUnits: 9,
      possessionDate: '2028-01-01',
      landAreaAcres: 2,
      addressText: 'Typed',
      footprint: '46A',
      lat: 23,
      lng: 72,
      regZone: 'sez',
      facts: { floors: 'G+19', lifts: '6', parking: '2 levels' },
      units: [
        {
          id: 'u1',
          unitKind: 'apartment',
          carpetAreaSqft: 1076,
          unitsTotal: 5,
          unitsAvailable: 1,
        },
      ],
      floorGroups: 1,
    };
    const out = fillingOf(held, [read()]);
    expect(out.project).toEqual({});
    expect(out.newUnits).toEqual([]);
    expect(out.unitCounts).toEqual([]);
  });

  it('fills the gaps of unit types and towers that are there', () => {
    const out = fillingOf(
      {
        ...empty,
        units: [
          {
            id: 'u1',
            unitKind: 'apartment',
            carpetAreaSqft: 1076,
            unitsTotal: null,
            unitsAvailable: null,
          },
          {
            id: 'u2',
            unitKind: 'apartment',
            carpetAreaSqft: 1100,
            unitsTotal: null,
            unitsAvailable: null,
          },
        ],
        towers: [
          {
            id: 't1',
            name: 'Tower A',
            floors: 18,
            unitsTotal: null,
            unitsAvailable: null,
            constructionStatus: 'under_construction',
            progressPct: null,
            expectedCompletion: null,
          },
        ],
      },
      [read()],
    );
    expect(out.unitCounts).toEqual([{ id: 'u1', unitsTotal: 3, unitsAvailable: 2 }]);
    expect(out.towers).toMatchObject([{ id: 't1', floors: 18, unitsTotal: 2, progressPct: 40 }]);
    expect(Object.keys(out.towers[0]!).join()).toBe(
      'id,name,floors,unitsTotal,unitsAvailable,constructionStatus,progressPct,expectedCompletion',
    );
  });

  it('adds up no land filed once per phase', () => {
    expect(fillingOf(empty, [read(), read()]).project.landAreaAcres).toBeUndefined();
  });
});

describe('plotOf', () => {
  it('reads the plot of this block only', () => {
    expect(plotOf('Plot No.- 46K & 46L of Block No.-46', 46)).toBe('46K & 46L');
    expect(plotOf('Building 15C1, Road 5', 15)).toBe('15C1');
    expect(plotOf('Plot No. 56C, GIFT City', 41)).toBeNull();
    expect(plotOf('Block 46, GIFT City', 46)).toBeNull();
  });
});

describe('websiteOf', () => {
  it('takes a web address and nothing else', () => {
    expect(websiteOf('https://example.com/a')).toBe('https://example.com/a');
    expect(websiteOf('NA')).toBeNull();
    expect(websiteOf('sales@example.com')).toBeNull();
    expect(websiteOf('javascript:alert(1)')).toBeNull();
  });
});

describe('documentUrl', () => {
  const body = {
    data: {
      projectdoc: {
        brochureOfCurrentProjectDocUId: 'a'.repeat(32),
        incomeTaxReturn1UId: 'b'.repeat(32),
      },
    },
  };

  it('gives the named files only', () => {
    expect(documentUrl(body, 'brochure')).toContain(`/vdms/download/${'a'.repeat(32)}`);
    expect(documentUrl(body, 'incomeTaxReturn1UId')).toBeNull();
    expect(documentUrl(body, 'layout-plan')).toBeNull();
  });
});
