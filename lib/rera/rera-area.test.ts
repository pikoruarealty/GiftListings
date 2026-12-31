import { describe, expect, it } from 'vitest';
import { balconySqmOf, reraAreaOf, reraKey, unitsOfFloors, unitsOfType } from './rera-area';
import type { ListedUnit } from './unit-list';

const unit = (number: string, carpetSqm: number, balconySqm?: number): ListedUnit => ({
  block: 'A',
  number,
  carpetSqm,
  ...(balconySqm === undefined ? {} : { balconySqm }),
  usage: 'Office',
  booked: null,
});

describe('balconySqmOf', () => {
  it('reads a filed figure, zero included, and nothing from a blank', () => {
    expect([124.73, '0', '', null, undefined, -1, 'x'].map(balconySqmOf)).toEqual([
      124.73,
      0,
      null,
      null,
      null,
      null,
      null,
    ]);
  });
});

describe('reraKey', () => {
  it('reads two copies alike whatever order their fields are in', () => {
    const area = { balconyMinSqft: 1, balconyMaxSqft: 2, totalMinSqft: 3, totalMaxSqft: 4 };
    const stored = { totalMaxSqft: 4, balconyMaxSqft: 2, totalMinSqft: 3, balconyMinSqft: 1 };
    expect(reraKey(stored)).toBe(reraKey(area));
    expect(reraKey(null)).toBe('');
  });
});

describe('reraAreaOf', () => {
  it('adds the two in square feet, so the total matches the figures shown', () => {
    expect(reraAreaOf([unit('101', 533.34, 124.73)])).toEqual({
      balconyMinSqft: 1343,
      balconyMaxSqft: 1343,
      totalMinSqft: 7084,
      totalMaxSqft: 7084,
    });
  });

  it('spans the units, one without a balcony included', () => {
    expect(reraAreaOf([unit('101', 100, 0), unit('102', 50, 10)])).toEqual({
      balconyMinSqft: 0,
      balconyMaxSqft: 108,
      totalMinSqft: 646,
      totalMaxSqft: 1076,
    });
  });

  it('says nothing where a figure is missing or there is no balcony at all', () => {
    expect(reraAreaOf([unit('101', 100, 10), unit('102', 100)])).toBeNull();
    expect(reraAreaOf([unit('101', 100, 0)])).toBeNull();
    expect(reraAreaOf([])).toBeNull();
  });
});

describe('unitsOfType', () => {
  const units = [unit('101', 100, 10), unit('102', 200, 20)];
  const type = (carpetAreaSqft: number, carpetAreaMaxSqft: number | null) => ({
    unitKind: 'office' as const,
    carpetAreaSqft,
    carpetAreaMaxSqft,
  });

  it('takes units only when the carpet figures are theirs to the square foot', () => {
    expect(unitsOfType(type(1076, 2153), units, 'commercial')).toHaveLength(2);
    expect(unitsOfType(type(2153, null), units, 'commercial')).toEqual([units[1]]);
    expect(unitsOfType(type(1100, 2153), units, 'commercial')).toBeNull();
    expect(unitsOfType(type(1500, null), units, 'commercial')).toBeNull();
  });

  it('leaves out the units outside a range: one bedroom count beside another', () => {
    const mixed = [unit('101', 40, 4), unit('102', 45, 5), unit('103', 60, 6)];
    expect(unitsOfType(type(431, 484), mixed, 'commercial')).toEqual(mixed.slice(0, 2));
  });
});

describe('unitsOfFloors', () => {
  const units = [unit('101', 100, 10), unit('102', 200, 20), unit('201', 100, 10)];
  const row = (floorTo: string, unitsPerFloor: number) => ({
    unitKind: 'office' as const,
    floorFrom: '1',
    floorTo,
    unitsPerFloor,
    carpetMinSqft: 1076,
    carpetMaxSqft: 2153,
  });

  it('takes the units on those floors when their count and sizes agree', () => {
    expect(unitsOfFloors(row('1', 2), units, 'commercial')).toHaveLength(2);
    expect(unitsOfFloors(row('1', 3), units, 'commercial')).toBeNull();
    // Floor 2 holds one unit, not two.
    expect(unitsOfFloors(row('2', 2), units, 'commercial')).toBeNull();
  });
});
