import { describe, expect, it } from 'vitest';
import { LINES } from '@/i18n/lines';
import { DEFAULT_RATES, mergeRates } from '@/lib/config/calc-rates';
import { breakEvenPct, buyerAhead, type Stay } from './buy-or-rent';
import { CALCULATORS, CALCULATOR_GROUPS, calculatorBySlug } from './index';
import { emiOf, loanFor, ltvPct, repay } from './math';
import { priceSheet, type Purchase } from './price';
import { amount, type Calculator, type Result, type Words } from './types';

const rates = DEFAULT_RATES;

const home: Purchase = {
  ratePerSqft: 8000,
  areaSqft: 1000,
  carpetSqft: 700,
  commercial: false,
  underConstruction: true,
  shopInHomes: false,
  womanBuyer: false,
  charges: [
    { label: 'PLC', basis: 'sqft', amount: 100, tax: 'unit', inAgreement: true },
    { label: 'Deposit', basis: 'fixed', amount: 50_000, tax: 'none', inAgreement: false },
    { label: 'Legal', basis: 'fixed', amount: 10_000, tax: 'service', inAgreement: false },
    { label: 'Parking', basis: 'fixed', amount: null, tax: 'unit', inAgreement: true },
  ],
};

describe('the price sheet', () => {
  it('adds the developer’s charges and the government’s', () => {
    const sheet = priceSheet(home, rates);
    expect(sheet).toMatchObject({
      basic: 8_000_000,
      agreementValue: 8_100_000,
      toDeveloper: 8_160_000,
      gstPct: 5,
      gstOnUnit: 405_000,
      gstOnServices: 1800,
      stampDuty: 396_900,
      registration: 81_000,
      tds: 81_000,
      unpriced: ['Parking'],
    });
    expect(sheet.total).toBe(8_160_000 + 405_000 + 1800 + 396_900 + 81_000);
  });

  it('knows the lower and the nil rates', () => {
    const cheap = { ...home, ratePerSqft: 4000, charges: [] };
    expect(priceSheet(cheap, rates)).toMatchObject({ gstPct: 1, tds: 0 });
    expect(priceSheet({ ...cheap, carpetSqft: null }, rates).gstPct).toBe(5);
    expect(priceSheet({ ...home, underConstruction: false }, rates).gstPct).toBe(0);
    expect(priceSheet({ ...home, commercial: true }, rates).gstPct).toBe(12);
    expect(priceSheet({ ...home, commercial: true, shopInHomes: true }, rates).gstPct).toBe(5);
    expect(priceSheet({ ...home, womanBuyer: true }, rates).registration).toBe(0);
  });
});

describe('loans', () => {
  it('works the instalment and its reverse', () => {
    expect(Math.round(emiOf(8_000_000, 8.5, 240))).toBe(69_426);
    expect(loanFor(emiOf(8_000_000, 8.5, 240), 8.5, 240)).toBeCloseTo(8_000_000, 0);
    expect(emiOf(1200, 0, 12)).toBe(100);
  });

  it('repays in full, and sooner when paid extra', () => {
    const plain = repay(1_000_000, 9, 120);
    expect(plain.months).toBe(120);
    expect(plain.years.reduce((sum, y) => sum + y.principal, 0)).toBeCloseTo(1_000_000, 0);
    const extra = repay(1_000_000, 9, 120, { monthly: 5000 });
    expect(extra.months).toBeLessThan(plain.months);
    expect(extra.interest).toBeLessThan(plain.interest);
  });

  it('lends less of a dearer home', () => {
    expect(ltvPct(3_000_000, rates)).toBe(90);
    expect(ltvPct(8_000_000, rates)).toBe(80);
    expect(ltvPct(20_000_000, rates)).toBe(75);
  });
});

describe('buy or rent', () => {
  const stay: Stay = {
    price: 10_000_000,
    buyingCosts: 600_000,
    downPct: 20,
    interestPct: 8.5,
    loanYears: 20,
    upkeepMonthly: 4000,
    sellingPct: 2,
    rentMonthly: 30_000,
    depositMonths: 2,
    risePct: 5,
    savingsPct: 8,
    waitMonths: 0,
    years: 5,
  };

  it('finds the price rise at which neither side wins', () => {
    const even = breakEvenPct(stay)!;
    expect(Math.abs(buyerAhead(stay, even))).toBeLessThan(100);
    expect(buyerAhead(stay, even + 1)).toBeGreaterThan(0);
    expect(breakEvenPct({ ...stay, rentMonthly: 45_000 })!).toBeLessThan(even);
    expect(breakEvenPct({ ...stay, waitMonths: 24 })!).toBeGreaterThan(even);
  });
});

describe('the screens', () => {
  const words = new Set(LINES.map((line) => line[0]));
  const said: string[] = [...Object.values(CALCULATOR_GROUPS)];
  const say = (w: Words) => said.push(typeof w === 'string' ? w : w.text);
  const read = (result: Result) => {
    if (result.headline) say(result.headline.label);
    for (const table of result.tables) {
      say(table.title);
      table.columns?.forEach(say);
      for (const row of table.rows) {
        // A stage or charge someone typed has no translation to have.
        if (typeof row.label !== 'string' || row.label !== 'Typed') say(row.label);
        if (row.note) say(row.note);
      }
    }
    result.excluded?.forEach(say);
    result.notes?.forEach(say);
  };

  /** Figures that make each calculator answer, with every branch that adds a line. */
  const filled: Record<string, Record<string, string>[]> = {
    'price-sheet': [
      { rate: '8000', area: '1000' },
      { rate: '8000', area: '1000', stage: 'ready', buyer: 'woman' },
    ],
    taxes: [{ price: '8000000' }],
    'payment-schedule': [{ price: '8000000' }],
    emi: [{ loan: '5000000' }],
    affordability: [{ income: '200000', savings: '2000000' }],
    prepayment: [{ loan: '5000000', monthly: '5000' }],
    'buy-or-rent': [
      { price: '10000000', rent: '30000', growth: '12' },
      { price: '10000000', rent: '30000', growth: '1' },
    ],
    'rent-cost': [{ rent: '100000' }],
    'rental-return': [{ cost: '10000000', rent: '30000' }],
    area: [{ area: '1000', carpet: '700', rate: '8000' }],
  };

  const run = (c: Calculator, values: Record<string, string>) => {
    const initial = Object.fromEntries(c.fields(rates).map((f) => [f.key, f.initial ?? '']));
    const rows = (c.list?.initial ?? []).map((r) =>
      'percent' in r ? { ...r, percent: '30' } : 'amount' in r ? { ...r, amount: '1000' } : r,
    );
    return c.compute({ values: { ...initial, ...values }, rows }, rates);
  };

  it('answers once enough is filled in', () => {
    for (const c of CALCULATORS) {
      expect(run(c, {}), c.slug).toBeNull();
      for (const values of filled[c.slug]!) expect(run(c, values), c.slug).not.toBeNull();
    }
    expect(calculatorBySlug('emi')?.title).toBe('Home loan EMI');
    expect(amount('₹1,25,000')).toBe(125_000);
    expect(amount('x')).toBeNull();
  });

  it('has a Hindi and Gujarati line for everything it says', () => {
    for (const c of CALCULATORS) {
      said.push(c.title, c.about);
      for (const f of c.fields(rates)) {
        said.push(f.label);
        if (f.hint) say(f.hint);
        // "5%" reads the same in every language.
        said.push(...(f.options ?? []).map((o) => o.label).filter((l) => /[a-z]/i.test(l)));
      }
      if (c.list) {
        said.push(c.list.title, c.list.addLabel);
        if (c.list.moreLabel) said.push(c.list.moreLabel);
        for (const col of c.list.columns) {
          said.push(col.label, ...(col.options ?? []).map((o) => o.label));
        }
        said.push(...c.list.initial.map((r) => r.label!));
      }
      for (const values of filled[c.slug]!) read(run(c, values)!);
    }
    expect([...new Set(said)].filter((line) => !words.has(line))).toEqual([]);
  });

  it('keeps a saved rate only when it is a usable number', () => {
    expect(mergeRates({ stampDutyPct: 5, registrationPct: -1 })).toMatchObject({
      stampDutyPct: 5,
      registrationPct: 1,
    });
    expect(mergeRates(null)).toEqual(rates);
  });
});
