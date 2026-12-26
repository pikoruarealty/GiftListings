import { describe, expect, it } from 'vitest';
import { matchWording } from './wording';

describe('why a project matches', () => {
  it('says what fits, and marks a price on request', () => {
    expect(
      matchWording([
        { ask: 'bedrooms', wanted: [3], have: [2, 3], met: true },
        { ask: 'metro', km: 0.9, withinKm: 1, met: true },
        { ask: 'feature', feature: 'pool', met: true },
        { ask: 'budget', monthly: false, fromInr: null, met: null },
      ]),
    ).toEqual({
      fits: ['3 BHK', '900 m from metro', 'Swimming pool'],
      differs: ['Price on request: may not fit your budget'],
    });
  });

  it('says what differs', () => {
    expect(
      matchWording([
        { ask: 'bedrooms', wanted: [3], have: [2], met: false },
        { ask: 'budget', monthly: false, fromInr: 18_000_000, met: false },
        { ask: 'feature', feature: 'pool', met: false },
      ]).differs,
    ).toEqual([
      '2 BHK, not 3 BHK',
      'Outside your budget: from ₹1.8 Cr',
      'Swimming pool: not listed',
    ]);
  });
});
