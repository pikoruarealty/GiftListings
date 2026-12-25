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
  formatMoneyRange,
  formatMoneyRate,
  usable,
  type Currency,
  type Rates,
} from '@/lib/money';
import type { AreaUnit } from '@/data/types';
import { useDevice } from './device-provider';

export const deviceCountry = () =>
  countryForTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);

const never = () => () => {};

interface CurrencyValue {
  currency: Currency;
  rates: Rates | null;
  setCurrency: (currency: Currency) => void;
  /** Amounts in rupees, written in the chosen currency. */
  money: (amountInr: number) => string;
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
  const value = useMemo<CurrencyValue>(
    () => ({
      currency,
      rates,
      setCurrency: (next) => store.setCurrency(next),
      money: (amount) => formatMoney(amount, currency, rates),
      range: (min, max) => formatMoneyRange(min, max, currency, rates),
      rate: (perSqft, unit) => formatMoneyRate(perSqft, unit, currency, rates),
    }),
    [currency, rates, store],
  );
  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): CurrencyValue {
  const value = useContext(CurrencyContext);
  if (!value) throw new Error('useCurrency must be used inside <CurrencyProvider>');
  return value;
}
