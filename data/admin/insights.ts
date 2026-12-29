/** What the admin's "Insights" screen shows. Server only, after `requireAdmin`. */
import 'server-only';
import { RATE_GROUPS } from '@/lib/config/calc-rates';
import { todayInIndia } from '@/lib/dates';
import { formatDate } from '@/lib/format';
import type { IfscaReading } from '@/lib/ifsca';
import { recheckDue } from '@/lib/insights';
import { PRICE_FRESH_DAYS } from '@/lib/rules/certified';
import { getCalcRates } from '../calc-rates';
import type { StoredFigure } from '../catalog/insights-repository';
import { readIfsca, readReportFigures } from '../db/insights';
import { getProjectRepository } from '../index';
import type { Mode } from '../types';
import { adminJobs, type AdminJob } from './inventory';

const RATE_NAME: Record<(typeof RATE_GROUPS)[number], string> = {
  duty: 'Stamp duty and registration',
  gst: 'GST on units under construction',
  tds: 'TDS on a purchase',
  loan: 'Home loans',
  rent: 'GST on rent',
};

/** Something a person typed that is old enough to check against its source again. */
export interface DueItem {
  id: string;
  what: string;
  since: string;
  href: string;
}

export interface AdminInsights {
  job: AdminJob | undefined;
  ifsca: IfscaReading | null;
  figures: (StoredFigure & { due: boolean })[];
  due: DueItem[];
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

export async function insightsForAdmin(): Promise<AdminInsights> {
  const today = todayInIndia();
  const [[job], ifsca, stored, rates, prices] = await Promise.all([
    adminJobs('ifsca'),
    readIfsca(),
    readReportFigures(),
    getCalcRates(),
    oldPrices(today),
  ]);
  const figures = stored.map((f) => ({ ...f, due: recheckDue(f.checkedOn, today) }));
  return {
    job,
    ifsca,
    figures,
    due: [
      ...figures
        .filter((f) => f.due)
        .map((f) => ({
          id: f.id,
          what: f.label.en,
          since: `Checked ${formatDate(f.checkedOn)}`,
          href: '/admin/insights',
        })),
      ...RATE_GROUPS.filter((g) => recheckDue(rates.sources[g].checkedOn, today)).map((g) => ({
        id: g,
        what: `Calculator rates: ${RATE_NAME[g]}`,
        since: `Checked ${formatDate(rates.sources[g].checkedOn)}`,
        href: '/admin/calculators',
      })),
      ...prices,
    ],
  };
}
