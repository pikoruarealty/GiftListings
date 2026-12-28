/** The arithmetic the calculators share. Rupees and months; rates as yearly percentages. */
import type { CalcRates } from '@/lib/config/calc-rates';

export function emiOf(principal: number, yearlyPct: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0;
  const r = yearlyPct / 1200;
  return r ? (principal * r) / (1 - (1 + r) ** -months) : principal / months;
}

/** The loan an instalment can carry: `emiOf` the other way round. */
export function loanFor(emi: number, yearlyPct: number, months: number): number {
  const r = yearlyPct / 1200;
  return r ? (emi * (1 - (1 + r) ** -months)) / r : emi * months;
}

export interface Repaid {
  months: number;
  interest: number;
  years: { year: number; principal: number; interest: number; balance: number }[];
}

/** Month by month, with anything paid on top taken straight off what is owed. */
export function repay(
  principal: number,
  yearlyPct: number,
  months: number,
  extra: { monthly?: number; once?: number; onceAtMonth?: number } = {},
): Repaid {
  const emi = emiOf(principal, yearlyPct, months);
  const r = yearlyPct / 1200;
  const result: Repaid = { months: 0, interest: 0, years: [] };
  let balance = principal;
  while (balance > 0.5 && result.months < months) {
    const interest = balance * r;
    const once = result.months + 1 === (extra.onceAtMonth ?? 1) ? (extra.once ?? 0) : 0;
    const off = Math.min(balance, emi - interest + (extra.monthly ?? 0) + once);
    balance -= off;
    const year = Math.floor(result.months / 12) + 1;
    const row = (result.years[year - 1] ??= { year, principal: 0, interest: 0, balance: 0 });
    row.principal += off;
    row.interest += interest;
    row.balance = balance;
    result.interest += interest;
    result.months += 1;
  }
  return result;
}

/** A bank lends at most this share of the price, without duty and registration. */
export function ltvPct(price: number, rates: CalcRates): number {
  // The bands are set by the size of the loan.
  if (price * (rates.ltvSmallPct / 100) <= rates.ltvSmallUptoInr) return rates.ltvSmallPct;
  if (price * (rates.ltvMidPct / 100) <= rates.ltvMidUptoInr) return rates.ltvMidPct;
  return rates.ltvLargePct;
}

/** The largest x in [0, top] for which `fits` holds, when it holds up to a point and not after. */
export function largest(fits: (x: number) => boolean, top: number): number {
  let low = 0;
  let high = top;
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2;
    if (fits(mid)) low = mid;
    else high = mid;
  }
  return low;
}
