import { describe, expect, it } from 'vitest';
import {
  blockNoOf,
  factsOf,
  floorOf,
  floorRunsOf,
  kindOf,
  projectTypeOf,
  unitTypesOf,
} from './draft';
import type { RegulatorRecord } from './types';
import type { ListedUnit } from './unit-list';

const unit = (number: string, carpetSqm: number, usage: string, booked = true): ListedUnit => ({
  block: 'A',
  number,
  carpetSqm,
  usage,
  booked,
});

describe('GujRERA draft', () => {
  it('reads the type and the block', () => {
    expect(projectTypeOf('Residential/Group Housing')).toBe('residential');
    expect(projectTypeOf('Commercial')).toBe('commercial');
    expect(projectTypeOf('Mixed Development')).toBe('mixed');
    expect(blockNoOf('Building No. 41E And 41F, Block 41, Zone 4')).toBe(41);
    expect(blockNoOf('Regalia, Plot No. 56C, Behind Gift Tower-2')).toBe(56);
    expect(blockNoOf('Block No.41H, Zone-04, Road 4A')).toBe(41);
    expect(blockNoOf('The Identity, BLOCK:-53M, B/S Prestige Tower')).toBe(53);
    expect(blockNoOf('Block 2019 Road')).toBeNull();
    expect(blockNoOf('Gift City, Gandhinagar')).toBeNull();
  });

  it('reads the floor from a unit number', () => {
    expect([
      floorOf('2'),
      floorOf('401'),
      floorOf('1204'),
      floorOf('12A03'),
      floorOf('A - 01231'),
    ]).toEqual(['GF', '4', '12', '12A', '12']);
    expect(floorOf('A-2p1-03')).toBe('2P1');
    expect(floorOf('PH')).toBeNull();
  });

  it('lists homes by size and offices as one range, with what is unbooked', () => {
    const homes = unitTypesOf(
      [unit('101', 58.5, 'Residential'), unit('102', 58.5, 'Residential', false)],
      'residential',
    );
    expect(homes).toEqual([
      expect.objectContaining({ label: 'Apartment', unitsTotal: 2, unitsAvailable: 1 }),
    ]);
    const work = unitTypesOf([unit('401', 44, 'Office'), unit('402', 163, 'Office')], 'commercial');
    expect(work).toEqual([
      expect.objectContaining({ label: 'Office', carpetAreaSqft: 474, carpetAreaMaxSqft: 1755 }),
    ]);
  });

  it('builds a floor table for shops and offices only', () => {
    const rows = floorRunsOf(
      [unit('1', 100, 'Shop'), unit('401', 50, 'Office'), unit('501', 60, 'Office')],
      'commercial',
    );
    expect(rows.map((r) => [r.floorFrom, r.floorTo, r.unitKind])).toEqual([
      ['GF', 'GF', 'retail_showroom'],
      ['4', '5', 'office'],
    ]);
    expect(floorRunsOf([unit('101', 58, 'Residential')], 'residential')).toEqual([]);
  });
});

describe('building facts from GujRERA', () => {
  const record = (floors: number | null, counted: [number, number][], towerCount = 1) =>
    ({
      coveredParkingSlots: 1426,
      declaredAmenityKeys: [],
      details: {
        towerCount,
        filing: { blocks: [{ floors, lifts: 12 }] },
        towers: counted.map(([levels, unitsPerFloor]) => ({ floors: levels, unitsPerFloor })),
      },
    }) as unknown as RegulatorRecord;

  it('takes filed floors, and counts flats only where the numbering reads', () => {
    expect(
      factsOf(
        record(
          34,
          [
            [31, 3],
            [31, 3],
          ],
          2,
        ),
        'residential',
      ),
    ).toEqual({
      towers: '2',
      floors: '34',
      lifts: '12',
      parking: '1,426 covered spaces',
      homes_per_floor: '3',
    });
    expect(factsOf(record(35, [[8, 9]]), 'residential')).toEqual({
      floors: '35',
      lifts: '12',
      parking: '1,426 covered spaces',
    });
    expect(factsOf(record(null, [[8, 9]]), 'commercial').floors).toBeUndefined();
  });
});

describe('a unit filed as "Other" in a mixed project', () => {
  const unit = (number: string, usage: string, carpetSqm: number) => ({
    block: 'A',
    number,
    usage,
    carpetSqm,
    booked: false,
  });

  it('is not counted as a home', () => {
    expect(kindOf('Other', 'mixed')).toBeNull();
    const types = unitTypesOf(
      [unit('A-101', 'Residential', 40), unit('A-0101', 'Other', 2185)],
      'mixed',
    );
    expect(types.map((t) => t.carpetAreaSqft)).toEqual([431]);
  });

  it('is still read by the side of a project that has only one', () => {
    expect(kindOf('Other', 'residential')).toBe('apartment');
    expect(kindOf('Other', 'commercial')).toBe('office');
  });
});
