/**
 * Buying against renting over a stay: what each leaves you with at the end. The buyer's money
 * goes into the home; the renter's down payment, and whatever either saves month by month, earns
 * the same return. No price rise is assumed: the figure found is the rise that evens them.
 */
import { emiOf, largest } from './math';

export interface Stay {
  price: number;
  /** Duty, registration, GST and the rest, paid at the start. */
  buyingCosts: number;
  downPct: number;
  interestPct: number;
  loanYears: number;
  upkeepMonthly: number;
  sellingPct: number;
  rentMonthly: number;
  depositMonths: number;
  /** Rent and upkeep both rise by this each year. */
  risePct: number;
  savingsPct: number;
  /** Until the unit is ready, the buyer pays rent as well. */
  waitMonths: number;
  years: number;
}

/** What the buyer ends ahead by, if the price moves by `growthPct` a year. */
export function buyerAhead(stay: Stay, growthPct: number): number {
  const loan = stay.price * (1 - stay.downPct / 100);
  const months = stay.loanYears * 12;
  const emi = emiOf(loan, stay.interestPct, months);
  const earn = stay.savingsPct / 1200;
  const deposit = stay.rentMonthly * stay.depositMonths;
  let owed = loan;
  let buyer = 0;
  let renter = stay.price - loan + stay.buyingCosts - deposit;
  for (let m = 0; m < stay.years * 12; m++) {
    const rise = (1 + stay.risePct / 100) ** Math.floor(m / 12);
    const rent = stay.rentMonthly * rise;
    const paid = m < months ? emi : 0;
    owed = Math.max(0, owed * (1 + stay.interestPct / 1200) - paid);
    const buying = paid + (m < stay.waitMonths ? rent : stay.upkeepMonthly * rise);
    buyer *= 1 + earn;
    renter *= 1 + earn;
    if (buying > rent) renter += buying - rent;
    else buyer += rent - buying;
  }
  const sale = stay.price * (1 + growthPct / 100) ** stay.years;
  const owner = sale * (1 - stay.sellingPct / 100) - owed + buyer;
  return owner - (renter + deposit);
}

/** The yearly price rise at which buying and renting come out the same; null if out of range. */
export function breakEvenPct(stay: Stay): number | null {
  const low = -30;
  const high = 50;
  if (buyerAhead(stay, low) > 0 || buyerAhead(stay, high) < 0) return null;
  return low + largest((x) => buyerAhead(stay, low + x) < 0, high - low);
}
