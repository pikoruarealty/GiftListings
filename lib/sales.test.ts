import { describe, expect, it } from 'vitest';
import type { PeriodRate, UseSales } from '@/data/types';
import { everyQuarter, periodAt, rateSeries } from './sales';

const rate = (period: string, units: number): PeriodRate => ({
  period,
  units,
  midPerSqftInr: 1,
  lowPerSqftInr: 1,
  highPerSqftInr: 1,
});
const use = (quarterly: PeriodRate[], yearly: PeriodRate[]) => ({ quarterly, yearly }) as UseSales;

describe('rateSeries', () => {
  const yearly = [rate('2025', 100)];

  it('takes quarters when they hold most of the agreements', () => {
    const quarterly = [rate('2025-1', 30), rate('2025-2', 30), rate('2025-3', 30)];
    expect(rateSeries(use(quarterly, yearly))).toBe(quarterly);
  });

  it('takes years when quarters are few or hold little', () => {
    expect(rateSeries(use([rate('2025-1', 90)], yearly))).toBe(yearly);
    const thin = [rate('2025-1', 10), rate('2025-2', 10), rate('2025-3', 10)];
    expect(rateSeries(use(thin, yearly))).toBe(yearly);
  });
});

describe('along time', () => {
  it('places a period at its middle and fills empty quarters', () => {
    expect([periodAt('2025'), periodAt('2025-1')]).toEqual([2025.5, 2025.125]);
    expect(
      everyQuarter([
        { quarter: '2024-4', units: 2 },
        { quarter: '2025-2', units: 1 },
      ]),
    ).toEqual([
      { quarter: '2024-4', units: 2 },
      { quarter: '2025-1', units: 0 },
      { quarter: '2025-2', units: 1 },
    ]);
  });
});
