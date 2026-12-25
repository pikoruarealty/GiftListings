/**
 * Exchange rates from ExchangeRate-API's open access endpoint: no key, updated once a day, cached
 * here for a day. Its terms require the credit link "Rates By Exchange Rate API" on pages that use
 * the rates, allow caching for our own use and forbid passing the data on
 * (https://www.exchangerate-api.com/docs/free). Nothing about a visitor is sent.
 */
import 'server-only';
import type { Rates } from './money';

const URL = 'https://open.er-api.com/v6/latest/INR';
const DAY_SECONDS = 24 * 60 * 60;

/** The last good answer, for when the service does not reply. */
let held: Rates | null = null;

export function readRates(body: unknown): Rates | null {
  const { result, rates, time_last_update_unix: at } = (body ?? {}) as Record<string, unknown>;
  const { USD, AED } = (rates ?? {}) as Record<string, unknown>;
  const positive = (n: unknown): n is number => typeof n === 'number' && n > 0;
  if (result !== 'success' || !positive(USD) || !positive(AED) || !positive(at)) return null;
  return { USD, AED, asOf: new Date(at * 1000).toISOString().slice(0, 10) };
}

/** Null when no rate has ever been had: the site then shows rupees only. */
export async function getRates(): Promise<Rates | null> {
  try {
    const res = await fetch(URL, {
      next: { revalidate: DAY_SECONDS },
      signal: AbortSignal.timeout(4000),
    });
    held = (res.ok ? readRates(await res.json()) : null) ?? held;
  } catch {
    // Kept quiet: the last rate, or rupees, is what the visitor sees.
  }
  return held;
}
