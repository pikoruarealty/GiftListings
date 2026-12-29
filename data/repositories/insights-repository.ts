import type { IfscaReading } from '@/lib/ifsca';
import type { Shortlist } from '@/lib/insights';
import type { InventoryRow, Mode, ReportFigure } from '../types';

/**
 * What the insights page shows. Server-side only (see data/index.ts). Open data: counts and dates,
 * never a unit number.
 */
export interface InsightsRepository {
  /** Whether there is anything to show: the links to the page appear only then. */
  hasAny(): Promise<boolean>;
  /** One side's published projects with their booking counts, by name, and the shortlists. */
  getBooking(mode: Mode): Promise<{ rows: InventoryRow[]; shortlists: Shortlist[] }>;
  getIfsca(): Promise<IfscaReading | null>;
  /** One side's figures typed from reports, newest first. */
  listReportFigures(mode: Mode): Promise<ReportFigure[]>;
}
