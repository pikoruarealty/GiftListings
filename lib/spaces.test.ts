import { describe, expect, it } from 'vitest';
import type { Configuration, FloorGroup } from '@/data/types';
import { spacesOf } from './spaces';

const unit = (patch: Partial<Configuration>) =>
  ({
    unitKind: 'office',
    carpetAreaSqft: 500,
    carpetAreaMaxSqft: null,
    areaIsCarpet: true,
    offerModes: ['buy', 'lease'],
    priceOnRequest: true,
    priceMinInr: null,
    priceMaxInr: null,
    rentMinInr: null,
    rentMaxInr: null,
    unitsTotal: 10,
    ...patch,
  }) as Configuration;

const floor = (floorFrom: string, floorTo: string) =>
  ({ unitKind: 'office', floorFrom, floorTo }) as FloorGroup;

describe('a project’s spaces', () => {
  it('adds up each kind, offices before shops', () => {
    const [office, shop] = spacesOf(
      [
        unit({ unitKind: 'retail_showroom', unitsTotal: 4 }),
        unit({ carpetAreaSqft: 700, carpetAreaMaxSqft: 900 }),
        unit({ carpetAreaSqft: 400, unitsTotal: 5 }),
      ],
      [floor('GF', '2'), floor('12A', '14'), floor('4', '9')],
    );
    expect(office).toMatchObject({
      kind: 'office',
      count: 15,
      sizeMin: 400,
      sizeMax: 900,
      floors: { from: 'GF', to: '14' },
      sale: null,
    });
    expect(shop).toMatchObject({ kind: 'retail_showroom', count: 4, floors: null });
  });

  it('leaves out a count it does not fully know', () => {
    expect(spacesOf([unit({}), unit({ unitsTotal: null })], [])[0]!.count).toBeNull();
  });
});
