import { describe, expect, it } from 'vitest';
import type { FiledRow } from './inventory';
import { MIN_SALES, salesOf } from './sales';

/** 100 sq m is 1,076.39 sq ft: a value of 10,763,900 is 10,000 a sq ft. */
const row = (more: Partial<FiledRow> = {}): FiledRow => ({
  block: 'A',
  number: '101',
  usage: 'Residential',
  carpetSqm: 100,
  booked: true,
  valueInr: 10_763_900,
  agreementOn: '2025-04-01',
  ...more,
});
const many = (count: number, more: Partial<FiledRow> = {}) =>
  Array.from({ length: count }, () => row(more));
const home = (rows: FiledRow[]) => salesOf(rows, 'residential', '2026-10-05').uses[0]!;

describe('salesOf', () => {
  it('counts agreements by quarter, and gives rates only for ten or more', () => {
    const use = home([...many(MIN_SALES), ...many(9, { agreementOn: '2026-01-15' })]);
    expect(use.booked).toEqual([
      { quarter: '2025-2', units: 10 },
      { quarter: '2026-1', units: 9 },
    ]);
    expect(use.quarterly.map((p) => [p.period, p.units, p.midPerSqftInr])).toEqual([
      ['2025-2', 10, 10_000],
    ]);
    expect(use.yearly.map((p) => p.period)).toEqual(['2025']);
  });

  it('gives the middle half’s range, and nothing of a unit not booked', () => {
    const values = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    const use = home([
      ...values.map((n) => row({ valueInr: n * 10_763_900 })),
      ...many(20, { booked: false, valueInr: 1 }),
    ]);
    expect(use.yearly[0]).toMatchObject({
      units: 11,
      lowPerSqftInr: 35_000,
      midPerSqftInr: 60_000,
      highPerSqftInr: 85_000,
    });
  });

  it('counts a booking with no usable date apart', () => {
    const use = home([
      ...many(2, { agreementOn: null }),
      row({ agreementOn: '2026-10-06' }),
      row(),
    ]);
    expect(use.undated).toBe(3);
    expect(use.booked).toEqual([{ quarter: '2025-2', units: 1 }]);
  });

  it('groups near sizes, and compares only the two latest years', () => {
    const use = home([
      ...many(6, { carpetSqm: 40 }),
      ...many(6, { carpetSqm: 42 }),
      ...many(12, { carpetSqm: 100, agreementOn: '2024-02-01' }),
      ...many(10, { carpetSqm: 100, agreementOn: '2026-02-01' }),
      ...many(3, { carpetSqm: 300 }),
    ]);
    expect(use.sizeYears).toEqual([2025, 2026]);
    expect(use.sizes.map((s) => [s.minSqft, s.maxSqft, s.units])).toEqual([
      [431, 452, 12],
      [1076, 1076, 10],
    ]);
    // Rounded to the lakh.
    expect(use.sizes[1]!.midTotalInr).toBe(10_800_000);
  });

  it('keeps each use apart and passes over units filed as "Other"', () => {
    const rows = [
      ...many(2, { usage: 'Commercial' }),
      ...many(2, { usage: 'Shop' }),
      ...many(2, { usage: 'Other' }),
    ];
    expect(salesOf(rows, 'commercial', '2026-10-05').uses.map((u) => u.use)).toEqual([
      'office',
      'shop',
    ]);
  });
});
