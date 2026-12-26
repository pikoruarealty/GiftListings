/** The calculators' rates: what the admin saved, over the starting values. Server only. */
import { mergeRates, type CalcRates } from '@/lib/config/calc-rates';
import { readSetting } from './db/settings';

export const CALC_RATES_KEY = 'calc_rates';

export async function getCalcRates(): Promise<CalcRates> {
  // Without a database there is nowhere they could have been changed.
  return mergeRates(process.env.DATABASE_URL ? await readSetting(CALC_RATES_KEY) : null);
}
