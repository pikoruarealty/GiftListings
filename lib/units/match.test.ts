import { describe, expect, it } from 'vitest';
import { outranked, sameUnit } from './match';

const listed = [
  { unitKind: 'apartment' as const, carpetAreaSqft: 1000 },
  { unitKind: 'office' as const, carpetAreaSqft: 500, carpetAreaMaxSqft: 2000 },
];

describe('matching a brochure unit to a listed one', () => {
  it('matches by kind and size, and never on a size that is not carpet area', () => {
    const read = (unitKind: 'apartment' | 'office', areaSqft: number) =>
      sameUnit(listed, { unitKind, areaSqft, areaBasis: 'carpet' });
    expect([read('apartment', 1015), read('apartment', 1100), read('office', 900)]).toEqual([
      0, -1, 1,
    ]);
    expect(sameUnit(listed, { unitKind: 'office', areaSqft: 900, areaBasis: 'not_stated' })).toBe(
      -1,
    );
  });
});

describe('several listed sizes close enough', () => {
  it('takes the closest, not the first', () => {
    const homes = [
      { unitKind: 'apartment' as const, carpetAreaSqft: 732 },
      { unitKind: 'apartment' as const, carpetAreaSqft: 746 },
    ];
    const read = (areaSqft: number) =>
      sameUnit(homes, { unitKind: 'apartment', areaSqft, areaBasis: 'carpet' });
    expect([read(743), read(731)]).toEqual([1, 0]);
  });
});

describe('a size that is not carpet area', () => {
  it('is left out when that kind is already listed by carpet area', () => {
    const held = [
      { unitKind: 'office' as const, carpetAreaSqft: 500, areaBasis: 'carpet' as const },
    ];
    expect(
      (['office', 'full_floor_plate', 'retail_showroom'] as const).map((unitKind) =>
        outranked(held, { unitKind, areaBasis: 'not_stated' }),
      ),
    ).toEqual([true, true, false]);
  });
});
