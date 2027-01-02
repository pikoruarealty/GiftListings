/**
 * What a filing's agreements show over time and by size, as figures for groups. Worked out while
 * the filing is read: no unit's value is kept, and a money figure needs `MIN_SALES` units.
 */
import type { InventoryUse, PeriodRate, ProjectType, SizeRate, UseSales } from '@/data/types';
import { USE_OF } from '@/lib/inventory';
import { kindOf } from './draft';
import type { FiledRow } from './inventory';

/** Fewer could point at one buyer, and swings too much to read as anything. */
export const MIN_SALES = 10;
/** Raise it when what is worked out changes: every filing is then read again. */
export const SALES_VERSION = 1;
/** Sizes within a tenth of each other are one group, widened up to a half until it has enough. */
const SIZE_STEP = 1.1;
const SIZE_LIMIT = 1.5;
const SQFT_PER_SQM = 10.7639;
const USE_ORDER: InventoryUse[] = ['home', 'office', 'shop'];

export interface StoredSales {
  version: number;
  /** The day of the filing the figures came from: never the reading's, if newer. */
  filedOn: string;
  uses: UseSales[];
}

interface Sale {
  on: string;
  sqft: number;
  valueInr: number;
}

const quantile = (sorted: number[], at: number) => {
  const i = (sorted.length - 1) * at;
  const low = sorted[Math.floor(i)]!;
  return low + (sorted[Math.ceil(i)]! - low) * (i - Math.floor(i));
};
const ascending = (values: number[]) => values.sort((a, b) => a - b);

function rateOf(sales: Sale[]) {
  const per = ascending(sales.map((s) => s.valueInr / s.sqft));
  return {
    units: sales.length,
    midPerSqftInr: Math.round(quantile(per, 0.5)),
    lowPerSqftInr: Math.round(quantile(per, 0.25)),
    highPerSqftInr: Math.round(quantile(per, 0.75)),
  };
}

const quarterOf = (day: string) => `${day.slice(0, 4)}-${Math.ceil(Number(day.slice(5, 7)) / 3)}`;

function groupedBy<T>(items: T[], key: (item: T) => string): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const item of items) groups.set(key(item), [...(groups.get(key(item)) ?? []), item]);
  return [...groups].sort(([a], [b]) => a.localeCompare(b));
}

const periods = (sales: Sale[], key: (sale: Sale) => string): PeriodRate[] =>
  groupedBy(sales, key)
    .filter(([, group]) => group.length >= MIN_SALES)
    .map(([period, group]) => ({ period, ...rateOf(group) }));

function sizes(sales: Sale[]): SizeRate[] {
  const groups: Sale[][] = [];
  for (const sale of [...sales].sort((a, b) => a.sqft - b.sqft)) {
    const group = groups.at(-1);
    const from = group?.[0]!.sqft ?? 0;
    const joins =
      group &&
      (sale.sqft <= from * SIZE_STEP ||
        (group.length < MIN_SALES && sale.sqft <= from * SIZE_LIMIT));
    if (joins) group.push(sale);
    else groups.push([sale]);
  }
  return groups
    .filter((group) => group.length >= MIN_SALES)
    .map((group) => ({
      minSqft: Math.round(group[0]!.sqft),
      maxSqft: Math.round(group.at(-1)!.sqft),
      // To the nearest lakh: a middle total must not be one buyer's exact figure.
      midTotalInr:
        Math.round(quantile(ascending(group.map((s) => s.valueInr)), 0.5) / 1_00_000) * 1_00_000,
      ...rateOf(group),
    }));
}

/** Booked units of each use. Units filed as "Other" are passed over. */
export function salesOf(rows: FiledRow[], projectType: ProjectType, filedOn: string): StoredSales {
  const uses = new Map<InventoryUse, { sales: Sale[]; dates: string[]; undated: number }>();
  for (const row of rows) {
    if (!row.booked || /^other/i.test(row.usage)) continue;
    const use = USE_OF[kindOf(row.usage, projectType)!];
    const held = uses.get(use) ?? { sales: [], dates: [], undated: 0 };
    uses.set(use, held);
    // A date after the filing that lists it is a slip.
    if (!row.agreementOn || row.agreementOn > filedOn) {
      held.undated += 1;
      continue;
    }
    held.dates.push(row.agreementOn);
    if (row.valueInr !== null) {
      const sqft = row.carpetSqm * SQFT_PER_SQM;
      held.sales.push({ on: row.agreementOn, sqft, valueInr: row.valueInr });
    }
  }
  return {
    version: SALES_VERSION,
    filedOn,
    uses: USE_ORDER.flatMap((use): UseSales[] => {
      const held = uses.get(use);
      if (!held) return [];
      // Sizes are compared within the two latest years, so a rise over time does not pose as one.
      const latest = Math.max(0, ...held.sales.map((s) => Number(s.on.slice(0, 4))));
      const recent = held.sales.filter((s) => Number(s.on.slice(0, 4)) >= latest - 1);
      const bySize = sizes(recent);
      return [
        {
          use,
          booked: groupedBy(held.dates, quarterOf).map(([quarter, dates]) => ({
            quarter,
            units: dates.length,
          })),
          undated: held.undated,
          quarterly: periods(held.sales, (s) => quarterOf(s.on)),
          yearly: periods(held.sales, (s) => s.on.slice(0, 4)),
          sizes: bySize,
          sizeYears: bySize.length ? [latest - 1, latest] : null,
        },
      ];
    }),
  };
}
