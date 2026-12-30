/**
 * What a person typed that is old enough to check against its source again. Server only, after
 * `requireAdmin`.
 */
import 'server-only';
import { RATE_GROUPS } from '@/lib/config/calc-rates';
import { recheckDue, todayInIndia } from '@/lib/dates';
import { formatDate } from '@/lib/format';
import { PRICE_FRESH_DAYS } from '@/lib/rules/certified';
import { getCalcRates } from '../calc-rates';
import { getProjectRepository } from '../index';
import type { Mode } from '../types';

const RATE_NAME: Record<(typeof RATE_GROUPS)[number], string> = {
  duty: 'Stamp duty and registration',
  gst: 'GST on units under construction',
  tds: 'TDS on a purchase',
  loan: 'Home loans',
  rent: 'GST on rent',
};

export interface DueItem {
  id: string;
  what: string;
  since: string;
  href: string;
}

/** Published projects whose price is older than the site counts as current. */
async function oldPrices(today: string): Promise<DueItem[]> {
  const projects = getProjectRepository({ english: true });
  const sides = await Promise.all(
    (['residential', 'commercial'] as Mode[]).map((mode) =>
      projects.list({ mode, pageSize: 1000 }),
    ),
  );
  const all = new Map(sides.flatMap((page) => page.items).map((p) => [p.id, p]));
  return [...all.values()]
    .filter((p) => p.priceAsOf && recheckDue(p.priceAsOf, today, PRICE_FRESH_DAYS))
    .map((p) => ({
      id: p.id,
      what: `Price of ${p.name}`,
      since: `Dated ${formatDate(p.priceAsOf)}`,
      href: `/admin/projects/${p.id}`,
    }));
}

/** Calculator rates over six months old and published prices over 90 days old. */
export async function dueForCheck(): Promise<DueItem[]> {
  const today = todayInIndia();
  const [rates, prices] = await Promise.all([getCalcRates(), oldPrices(today)]);
  return [
    ...RATE_GROUPS.filter((g) => recheckDue(rates.sources[g].checkedOn, today)).map((g) => ({
      id: g,
      what: `Calculator rates: ${RATE_NAME[g]}`,
      since: `Checked ${formatDate(rates.sources[g].checkedOn)}`,
      href: '/admin/calculators',
    })),
    ...prices,
  ];
}
