import { describe, expect, it } from 'vitest';
import {
  compareFloor,
  cutFloors,
  floorRangeLabel,
  floorRanges,
  groupFloors,
  joinFloors,
  sameFloors,
  statedFloor,
  type RegisteredFloor,
} from './floors';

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

describe('floors read from a brochure', () => {
  const read = (from: string, to: string, unitsPerFloor: number) => ({
    floorFrom: from,
    floorTo: to,
    unitKind: 'office' as const,
    unitsPerFloor,
    floorSqft: null,
    areaBasis: null,
    page: 1,
  });
  const row = (floorFrom: string, floorTo: string, unitsPerFloor: number) => ({
    floorFrom,
    floorTo,
    unitKind: 'office' as const,
    unitsPerFloor,
  });

  it('joins neighbouring floors with the same on each, 12A included', () => {
    const joined = joinFloors([
      read('12', '12', 11),
      read('11', '11', 11),
      read('12A', '12A', 11),
      read('14', '14', 2),
      read('16', '16', 2),
    ]);
    expect(joined.map((f) => [f.floorFrom, f.floorTo])).toEqual([
      ['11', '12A'],
      ['14', '14'],
      ['16', '16'],
    ]);
  });

  it('has nothing to take from floors the table already groups', () => {
    const table = [row('14', '17', 2)];
    expect(compareFloor(statedFloor(read('15', '15', 2)), table).state).toBe('same');
    expect(compareFloor(statedFloor(read('15', '15', 1)), table)).toMatchObject({
      state: 'differs',
      canCopy: true,
    });
  });

  it('cuts a row at the floors stated and keeps the rest as it was', () => {
    const { parts, gaps } = cutFloors(read('26', '26', 1), [row('25', '29', 8)]);
    expect(parts[0]).toMatchObject({
      floorFrom: '26',
      floorTo: '26',
      rest: [
        { floorFrom: '25', floorTo: '25' },
        { floorFrom: '27', floorTo: '29' },
      ],
    });
    expect(gaps).toEqual([]);
  });

  it('names a cut as the building does, and adds the floors no row covered', () => {
    const cut = cutFloors(read('14', '18', 1), [row('11', '14', 8)], ['12A']);
    expect(cut.parts[0]!.rest).toEqual([{ floorFrom: '11', floorTo: '12A' }]);
    expect(cut.gaps).toEqual([{ floorFrom: '15', floorTo: '18' }]);
  });
});

describe('sameFloors', () => {
  const row = (floorFrom: string, floorTo: string, unitsPerFloor: number) => ({
    floorFrom,
    floorTo,
    unitKind: 'office' as const,
    unitsPerFloor,
    carpetMinSqft: null,
    carpetMaxSqft: null,
    floorPlanMediaId: null,
  });
  const floors = (rows: ReturnType<typeof row>[]) =>
    sameFloors(rows).map((line) => [line[0]!.unitsPerFloor, floorRanges(line).join(', ')]);

  it('makes one line of the floors that say the same, from the bottom up', () => {
    const rows = [row('10', '10', 11), row('7', '9', 12), row('4', '6', 11), row('11', '13', 12)];
    expect(floors(rows)).toEqual([
      [11, '4 – 6, 10'],
      [12, '7 – 9, 11 – 13'],
    ]);
  });

  it('runs neighbouring rows together', () => {
    expect(floors([row('15', '17', 12), row('18', '18', 12)])).toEqual([[12, '15 – 18']]);
  });

  it('keeps apart rows that differ in a size or in the owner answer', () => {
    const rows = [
      row('2', '2', 4),
      { ...row('3', '3', 4), carpetMinSqft: 500 },
      { ...row('4', '4', 4), partAnswer: 'refused' },
    ];
    expect(sameFloors(rows)).toHaveLength(3);
  });

  it('ignores the kind of area where there is no size', () => {
    const rows = [{ ...row('2', '2', 4), floorAreaBasis: 'not_stated' as const }, row('4', '4', 4)];
    expect(sameFloors(rows)).toHaveLength(1);
  });
});
