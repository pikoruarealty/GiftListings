'use server';

/** The calculators' rates form. Checks the admin first: a page is not a guard. */
import { InputError, date, need, num } from '@/lib/admin-input';
import { RATE_GROUPS, RATE_KEYS, type CalcRates } from '@/lib/config/calc-rates';
import { todayInIndia } from '@/lib/dates';
import { CALC_RATES_KEY } from '../calc-rates';
import { writeSetting } from '../db/settings';
import { act, type ActionState } from './act';

export async function saveRatesAction(_: ActionState, form: FormData) {
  return act(async () => {
    const rates = {} as CalcRates;
    for (const key of RATE_KEYS) {
      const value = num(form, key, key);
      if (value == null) throw new InputError('Every figure is needed.');
      if (key.endsWith('Pct') && value > 100) throw new InputError('A percentage is at most 100.');
      rates[key] = value;
    }
    rates.sources = {} as CalcRates['sources'];
    for (const group of RATE_GROUPS) {
      const url = need(form, `${group}.url`, "Source's address", 500);
      if (!/^https:\/\//.test(url))
        throw new InputError("A source's address starts with https://.");
      const checkedOn = date(form, `${group}.checkedOn`, 'Checked on');
      if (!checkedOn) throw new InputError('Say when each source was checked.');
      if (checkedOn > todayInIndia()) throw new InputError('Checked on cannot be in the future.');
      rates.sources[group] = {
        name: need(form, `${group}.name`, 'Source', 160),
        url,
        checkedOn,
      };
    }
    await writeSetting(CALC_RATES_KEY, rates);
    return 'Saved. The calculators use these now.';
  });
}
