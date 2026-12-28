'use client';

/**
 * Which currency prices show in: the one chosen (from the dropdown, or with a phone's country
 * code), else what the device's time zone suggests. The server always renders rupees.
 */
import { createContext, useContext, useMemo, useSyncExternalStore } from 'react';
import {
  countryForTimeZone,
  currencyForCountry,
  formatMoney,
  formatMoneyExact,
  formatMoneyRange,
  formatMoneyRate,
  usable,
  type Currency,
  type Rates,
} from '@/lib/money';
import type { AreaUnit } from '@/data/types';
import { useDevice } from './device-provider';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';

export const deviceCountry = () =>
  countryForTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);

const never = () => () => {};

interface CurrencyValue {
  currency: Currency;
  rates: Rates | null;
  setCurrency: (currency: Currency) => void;
  /** Amounts in rupees, written in the chosen currency. */
  money: (amountInr: number) => string;
  /** Every rupee (or unit), with no Lac or Cr. */
  exact: (amountInr: number) => string;
  range: (minInr: number | null | undefined, maxInr: number | null | undefined) => string;
  rate: (ratePerSqftInr: number, unit: AreaUnit) => string;
}

const CurrencyContext = createContext<CurrencyValue | null>(null);

export function CurrencyProvider({
  rates,
  children,
}: {
  rates: Rates | null;
  children: React.ReactNode;
}) {
  const { currency: chosen, store } = useDevice();
  const guessed = useSyncExternalStore(
    never,
    () => currencyForCountry(deviceCountry()),
    () => 'INR' as Currency,
  );
  const currency = usable(chosen ?? guessed, rates);
  const t = useT();
  const value = useMemo<CurrencyValue>(
    () => ({
      currency,
      rates,
      setCurrency: (next) => store.setCurrency(next),
      money: (amount) => localWords(formatMoney(amount, currency, rates), t),
      exact: (amount) => formatMoneyExact(amount, currency, rates),
      range: (min, max) => localWords(formatMoneyRange(min, max, currency, rates), t),
      rate: (perSqft, unit) => localWords(formatMoneyRate(perSqft, unit, currency, rates), t),
    }),
    [currency, rates, store, t],
  );
  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): CurrencyValue {
  const value = useContext(CurrencyContext);
  if (!value) throw new Error('useCurrency must be used inside <CurrencyProvider>');
  return value;
}
