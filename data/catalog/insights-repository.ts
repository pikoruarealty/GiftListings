/** Booking counts come from the inventory repository, so published projects only. */
import type { Language } from '@/lib/config/consent';
import type { IfscaReading } from '@/lib/ifsca';
import { shortlistsOf } from '@/lib/insights';
import type { InsightsRepository } from '../repositories/insights-repository';
import type { InventoryRepository } from '../repositories/inventory-repository';
import type { ReportFigure } from '../types';

/** A report figure as stored: its words in up to three languages, and when a person checked it. */
export interface StoredFigure extends Omit<ReportFigure, 'label'> {
  label: { en: string; hi: string | null; gu: string | null };
  checkedOn: string;
}

export interface FiguresSource {
  ifsca(): Promise<IfscaReading | null>;
  reports(): Promise<StoredFigure[]>;
}

export function createInsightsRepository(
  inventory: InventoryRepository,
  figures: FiguresSource,
  language: () => Promise<Language>,
): InsightsRepository {
  return {
    async hasAny() {
      const [units, ifsca, reports] = await Promise.all([
        inventory.hasAny(),
        figures.ifsca(),
        figures.reports(),
      ]);
      return units || !!ifsca?.figures.length || reports.length > 0;
    },

    async getBooking(mode) {
      const rows = (await inventory.search({ mode, status: 'all' })).sort((a, b) =>
        a.project.name.localeCompare(b.project.name),
      );
      return { rows, shortlists: shortlistsOf(rows) };
    },

    getIfsca: () => figures.ifsca(),

    async listReportFigures(mode) {
      const [stored, locale] = await Promise.all([figures.reports(), language()]);
      return stored
        .filter((f) => f.side === 'both' || f.side === mode)
        .map(({ id, label, value, sourceName, sourceUrl, asOf, side }) => ({
          id,
          label: label[locale] || label.en,
          value,
          sourceName,
          sourceUrl,
          asOf,
          side,
        }))
        .sort((a, b) => b.asOf.localeCompare(a.asOf) || a.label.localeCompare(b.label));
    },
  };
}
