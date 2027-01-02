/** How a use's agreements are laid along time. */
import type { PeriodRate, UseSales } from '@/data/types';

/** Quarters where they hold most of what the years do, otherwise years. */
export function rateSeries(use: UseSales): PeriodRate[] {
  const counted = (rates: PeriodRate[]) => rates.reduce((sum, r) => sum + r.units, 0);
  const quarters =
    use.quarterly.length >= 3 && counted(use.quarterly) >= 0.75 * counted(use.yearly);
  return quarters ? use.quarterly : use.yearly;
}

/** Where "2025" or "2025-3" sits along a line of years: at the middle of its time. */
export function periodAt(period: string): number {
  const [year, quarter] = period.split('-').map(Number);
  return quarter ? year! + (quarter - 1) / 4 + 0.125 : year! + 0.5;
}

/** Every quarter from the first with an agreement to the last, the empty ones too. */
export function everyQuarter(booked: UseSales['booked']): UseSales['booked'] {
  if (!booked.length) return [];
  const index = (quarter: string) => {
    const [year, q] = quarter.split('-').map(Number);
    return year! * 4 + q! - 1;
  };
  const units = new Map(booked.map((b) => [index(b.quarter), b.units]));
  const first = index(booked[0]!.quarter);
  return Array.from({ length: index(booked.at(-1)!.quarter) - first + 1 }, (_, i) => {
    const at = first + i;
    return { quarter: `${Math.floor(at / 4)}-${(at % 4) + 1}`, units: units.get(at) ?? 0 };
  });
}
