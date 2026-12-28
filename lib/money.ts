/**
 * Prices are stored and set in rupees. Dirhams and US dollars are shown as a guide, converted at the day's
 * rate (lib/rates); nothing is ever priced, filtered or stored in them.
 */
import {
  areaUnitLabel,
  formatInr,
  formatInteger,
  formatRate,
  PRICE_ON_REQUEST,
  SQFT_PER_SQM,
} from '@/lib/format';
import type { AreaUnit } from '@/data/types';

export const CURRENCIES = ['INR', 'AED', 'USD'] as const;
export type Currency = (typeof CURRENCIES)[number];

export const CURRENCY_LABEL: Record<Currency, string> = {
  INR: 'INR (₹)',
  AED: 'AED (د.إ)',
  USD: 'USD ($)',
};

export interface Rates {
  /** One rupee in each currency. */
  USD: number;
  AED: number;
  /** The day the rates are from, "2026-12-25". */
  asOf: string;
}

export const isCurrency = (value: unknown): value is Currency =>
  CURRENCIES.includes(value as Currency);

/** India sees rupees, the UAE dirhams, everyone else US dollars (user, 2026-12-25). */
export const currencyForCountry = (iso: string): Currency =>
  iso === 'IN' ? 'INR' : iso === 'AE' ? 'AED' : 'USD';

/** The country a device's time zone suggests; nothing is looked up or sent. */
export function countryForTimeZone(zone: string | undefined): string {
  if (zone === 'Asia/Kolkata' || zone === 'Asia/Calcutta') return 'IN';
  if (zone === 'Asia/Dubai') return 'AE';
  // Unknown: rupees, the price as set. Any other known zone is somewhere else.
  return zone ? 'US' : 'IN';
}

const PREFIX = { AED: 'AED ', USD: '$' } as const;

const round = (value: number, places: number) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: places }).format(value);

/** "$1.35M", "$135K", "$1,450"; three figures are as fine as a converted guide needs. */
function foreign(value: number, currency: 'AED' | 'USD'): string {
  const rounded = value >= 10_000 ? Number(value.toPrecision(3)) : Math.round(value);
  const text =
    rounded >= 1_000_000
      ? `${round(rounded / 1_000_000, 2)}M`
      : rounded >= 10_000
        ? `${round(rounded / 1000, 1)}K`
        : round(rounded, 0);
  return `${PREFIX[currency]}${text}`;
}

/** The currency really used: rupees whenever there is no rate. */
export const usable = (currency: Currency, rates: Rates | null): Currency =>
  rates ? currency : 'INR';

export function formatMoney(amountInr: number, currency: Currency, rates: Rates | null): string {
  if (currency === 'INR' || !rates) return formatInr(amountInr);
  return foreign(Math.max(0, amountInr) * rates[currency], currency);
}

export function formatMoneyRange(
  minInr: number | null | undefined,
  maxInr: number | null | undefined,
  currency: Currency,
  rates: Rates | null,
): string {
  if (minInr == null && maxInr == null) return PRICE_ON_REQUEST;
  const a = formatMoney(minInr ?? maxInr!, currency, rates);
  const b = formatMoney(maxInr ?? minInr!, currency, rates);
  return a === b ? a : `${a} – ${b}`;
}

const WHOLE = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/** Every rupee, or every unit of the chosen currency: for sums a visitor checks line by line. */
export function formatMoneyExact(
  amountInr: number,
  currency: Currency,
  rates: Rates | null,
): string {
  if (currency === 'INR' || !rates) return `₹${formatInteger(Math.max(0, amountInr))}`;
  return `${PREFIX[currency]}${WHOLE.format(Math.max(0, amountInr) * rates[currency])}`;
}

/** Price per area, in the chosen currency and area unit. */
export function formatMoneyRate(
  ratePerSqftInr: number,
  unit: AreaUnit,
  currency: Currency,
  rates: Rates | null,
): string {
  if (currency === 'INR' || !rates) return formatRate(ratePerSqftInr, unit);
  const perUnit = unit === 'sqm' ? ratePerSqftInr * SQFT_PER_SQM : ratePerSqftInr;
  return `${foreign(perUnit * rates[currency], currency)} / ${areaUnitLabel(unit)}`;
}
