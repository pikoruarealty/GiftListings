import { describe, expect, it } from 'vitest';
import { floorRangeLabel, groupFloors, type RegisteredFloor } from './floors';

const floor = (name: string, ...sizes: number[]): RegisteredFloor => ({
  floor: name,
  units: sizes.map((carpetSqft) => ({ use: 'office', carpetSqft })),
});

describe('groupFloors', () => {
  it('joins neighbouring floors with the same number of units and widens the sizes', () => {
    expect(groupFloors([floor('4', 500, 600), floor('5', 450, 700)])).toEqual([
      {
        floorFrom: '4',
        floorTo: '5',
        unitKind: 'office',
        unitsPerFloor: 2,
        carpetMinSqft: 450,
        carpetMaxSqft: 700,
      },
    ]);
  });

  it('starts a new row when the count, the use or the numbering breaks', () => {
    const shops: RegisteredFloor = {
      floor: '3',
      units: [{ use: 'retail_showroom', carpetSqft: 9 }],
    };
    const rows = groupFloors([
      floor('1', 500),
      floor('2', 500, 500),
      shops,
      floor('17', 500),
      floor('19', 500),
    ]);
    expect(rows.map((r) => [r.floorFrom, r.floorTo])).toEqual([
      ['1', '1'],
      ['2', '2'],
      ['3', '3'],
      ['17', '17'],
      ['19', '19'],
    ]);
  });

  it('keeps each use of a shared floor on its own row', () => {
    const shared = (name: string): RegisteredFloor => ({
      floor: name,
      units: [
        { use: 'retail_showroom', carpetSqft: 100 },
        { use: 'office', carpetSqft: 200 },
      ],
    });
    expect(groupFloors([shared('1'), shared('2')])).toMatchObject([
      { unitKind: 'retail_showroom', floorFrom: '1', floorTo: '2' },
      { unitKind: 'office', floorFrom: '1', floorTo: '2' },
    ]);
  });

  it('counts 12A as the floor between 12 and 14', () => {
    const rows = groupFloors([floor('12', 1), floor('12A', 1), floor('14', 1)]);
    expect(rows).toMatchObject([{ floorFrom: '12', floorTo: '14' }]);
  });

  it('names the ground floor', () => {
    expect(floorRangeLabel('GF', '2')).toBe('Ground – 2');
    expect(floorRangeLabel('12A', '12A')).toBe('12A');
  });
});
