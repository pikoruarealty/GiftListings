/**
 * The insights page's GIFT City figures, kept in `site_setting`: IFSCA's as the job read them, and
 * report figures a person typed. Callers check the admin before writing.
 */
import type { IfscaReading } from '@/lib/ifsca';
import type { StoredFigure } from '../catalog/insights-repository';
import { readSetting, writeSetting } from './settings';

const IFSCA_KEY = 'ifsca_figures';
const REPORT_KEY = 'report_figures';

export async function readIfsca(): Promise<IfscaReading | null> {
  return (await readSetting(IFSCA_KEY)) as IfscaReading | null;
}

export const writeIfsca = (reading: IfscaReading) => writeSetting(IFSCA_KEY, reading);

export async function readReportFigures(): Promise<StoredFigure[]> {
  return ((await readSetting(REPORT_KEY)) ?? []) as StoredFigure[];
}

export const writeReportFigures = (figures: StoredFigure[]) => writeSetting(REPORT_KEY, figures);
