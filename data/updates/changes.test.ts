import { describe, expect, it } from 'vitest';
import type { LiveCopy } from '../db/live';
import { publishedChanges } from './changes';

const unit = (patch: Record<string, unknown> = {}) => ({
  offerModes: ['buy'],
  priceOnRequest: true,
  priceMinInr: null,
  priceMaxInr: null,
  rentMinInr: null,
  rentMaxInr: null,
  ...patch,
});

const copy = (units: object[], project: Record<string, unknown> = {}) =>
  ({
    configurations: units,
    project: { possessionDate: '2028-12-31', stage: 'under_construction', ...project },
  }) as unknown as LiveCopy;

const priced = (min: number, max: number) =>
  unit({ priceOnRequest: false, priceMinInr: min, priceMaxInr: max });

describe('what a publish changed', () => {
  it('says nothing when nothing a follower cares about moved', () => {
    expect(publishedChanges(copy([unit()]), copy([unit()]))).toEqual([]);
  });

  it('tells a price listed, then changed, but not one taken down', () => {
    expect(publishedChanges(copy([unit()]), copy([priced(100, 200)]))).toEqual([
      { kind: 'price', from: null, to: { minInr: 100, maxInr: 200 } },
    ]);
    expect(publishedChanges(copy([priced(100, 200)]), copy([priced(100, 250)]))).toEqual([
      {
        kind: 'price',
        from: { minInr: 100, maxInr: 200 },
        to: { minInr: 100, maxInr: 250 },
      },
    ]);
    expect(publishedChanges(copy([priced(100, 200)]), copy([unit()]))).toEqual([]);
  });

  it('tells rent and lease apart', () => {
    const offered = unit({ offerModes: ['lease'], rentMinInr: 50_000 });
    expect(publishedChanges(copy([unit()]), copy([offered]))).toEqual([
      { kind: 'lease', from: null, to: { minInr: 50_000, maxInr: 50_000 } },
    ]);
  });

  it('tells a moved completion date and a ready building', () => {
    const after = copy([unit()], { possessionDate: '2029-06-30', stage: 'ready_to_move' });
    expect(publishedChanges(copy([unit()]), after)).toEqual([
      { kind: 'completion', from: '2028-12-31', to: '2029-06-30' },
      { kind: 'ready' },
    ]);
  });
});
