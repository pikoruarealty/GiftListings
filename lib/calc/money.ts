/** Loans: instalment, paying early, and what one can afford. */
import { emiOf, largest, loanFor, ltvPct, repay } from './math';
import { priceSheet } from './price';
import { RANGE } from './ranges';
import { amount, type Calculator, type Field, type Table } from './types';

const loanFields = (rates: { interestPct: number; loanYears: number }): Field[] => [
  {
    key: 'rate',
    label: 'Interest a year',
    kind: 'number',
    unit: 'percent',
    slider: RANGE.interest,
    initial: String(rates.interestPct),
    hint: 'Use your bank’s offer.',
  },
  {
    key: 'years',
    label: 'Loan period',
    kind: 'number',
    unit: 'years',
    slider: RANGE.years,
    initial: String(rates.loanYears),
  },
];

function loanInput(values: Record<string, string>) {
  const loan = amount(values.loan);
  const rate = amount(values.rate);
  const years = amount(values.years);
  if (!loan || rate == null || !years || years > 40) return null;
  return { loan, rate, months: Math.round(years * 12) };
}

export const emiCalc: Calculator = {
  slug: 'emi',
  title: 'Home loan EMI',
  about: 'The monthly instalment, the interest in all, and each year’s balance.',
  group: 'loan',
  sources: [],
  fields: (rates) => [
    { key: 'loan', label: 'Loan amount', kind: 'money', slider: RANGE.loan },
    ...loanFields(rates),
  ],
  compute({ values }) {
    const input = loanInput(values);
    if (!input) return null;
    const emi = emiOf(input.loan, input.rate, input.months);
    const paid = repay(input.loan, input.rate, input.months);
    const years: Table = {
      title: 'Year by year',
      columns: ['Principal', 'Interest', 'Still owed'],
      rows: paid.years.map((y) => ({
        label: { text: 'Year {n}', values: { n: y.year } },
        cells: [{ inr: y.principal }, { inr: y.interest }, { inr: y.balance }],
      })),
    };
    return {
      headline: { label: 'Monthly instalment', value: { inr: emi } },
      tables: [
        {
          title: 'In all',
          rows: [
            { label: 'Loan', cells: [{ inr: input.loan }] },
            { label: 'Interest', cells: [{ inr: paid.interest }] },
            {
              label: 'Paid to the bank',
              cells: [{ inr: input.loan + paid.interest }],
              strong: true,
            },
          ],
        },
        years,
      ],
      excluded: ['Processing fee, insurance and other bank charges'],
    };
  },
};

export const prepayCalc: Calculator = {
  slug: 'prepayment',
  title: 'Loan prepayment',
  about: 'What paying extra saves, in money and in time.',
  group: 'loan',
  sources: [],
  fields: (rates) => [
    { key: 'loan', label: 'Loan outstanding', kind: 'money', slider: RANGE.loan },
    ...loanFields(rates),
    { key: 'monthly', label: 'Extra every month', kind: 'money', optional: true },
    { key: 'once', label: 'One extra payment', kind: 'money', optional: true },
    {
      key: 'after',
      label: 'Paid after how many months?',
      kind: 'number',
      stepper: { min: 1, max: 360 },
      initial: '12',
      showIf: (i) => !!amount(i.values.once),
    },
  ],
  compute({ values }) {
    const input = loanInput(values);
    const monthly = amount(values.monthly) ?? 0;
    const once = amount(values.once) ?? 0;
    if (!input || (!monthly && !once)) return null;
    const before = repay(input.loan, input.rate, input.months);
    const after = repay(input.loan, input.rate, input.months, {
      monthly,
      once,
      onceAtMonth: Math.max(1, Math.round(amount(values.after) ?? 1)),
    });
    return {
      headline: { label: 'Interest saved', value: { inr: before.interest - after.interest } },
      tables: [
        {
          title: 'Before and after',
          columns: ['As now', 'Paying extra'],
          rows: [
            {
              label: 'Months left',
              cells: [{ count: before.months }, { count: after.months }],
            },
            { label: 'Interest', cells: [{ inr: before.interest }, { inr: after.interest }] },
          ],
        },
      ],
      notes: [
        {
          text: 'You finish {months} months sooner. The instalment stays the same.',
          values: { months: before.months - after.months },
        },
      ],
      excluded: ['Any prepayment charge your bank may take, mainly on fixed-rate loans'],
    };
  },
};

export const affordCalc: Calculator = {
  slug: 'affordability',
  title: 'What can I afford?',
  about: 'The price your income and savings can carry, duty and tax included.',
  group: 'loan',
  sources: ['loan', 'duty', 'gst'],
  fields: (rates) => [
    {
      key: 'income',
      label: 'Monthly income in hand',
      kind: 'money',
      unit: 'monthly',
      slider: RANGE.income,
    },
    {
      key: 'emis',
      label: 'Instalments you already pay',
      kind: 'money',
      unit: 'monthly',
      optional: true,
    },
    { key: 'savings', label: 'Savings you can put in', kind: 'money', slider: RANGE.savings },
    {
      key: 'share',
      label: 'Share of income for instalments',
      kind: 'number',
      unit: 'percent',
      slider: RANGE.share,
      initial: '50',
      hint: 'Banks each set their own limit.',
    },
    ...loanFields(rates),
    {
      key: 'stage',
      label: 'Is it ready?',
      kind: 'choice',
      initial: 'under',
      options: [
        { value: 'under', label: 'Under construction' },
        { value: 'ready', label: 'Ready to move' },
      ],
      hint: 'Ready means it has its completion certificate.',
    },
  ],
  compute({ values }, rates) {
    const income = amount(values.income);
    const savings = amount(values.savings);
    const share = amount(values.share);
    const rate = amount(values.rate);
    const years = amount(values.years);
    if (!income || savings == null || !share || rate == null || !years) return null;
    const emi = Math.max(0, (income * Math.min(share, 100)) / 100 - (amount(values.emis) ?? 0));
    const carried = loanFor(emi, rate, Math.round(years * 12));
    const at = (price: number) =>
      priceSheet(
        {
          ratePerSqft: price,
          areaSqft: 1,
          carpetSqft: null,
          commercial: false,
          underConstruction: values.stage !== 'ready',
          shopInHomes: false,
          womanBuyer: false,
          charges: [],
        },
        rates,
      );
    const loanAt = (price: number) => Math.min(carried, (price * ltvPct(price, rates)) / 100);
    const price = largest((p) => at(p).total - loanAt(p) <= savings, 1_000_000_000);
    const sheet = at(price);
    const loan = loanAt(price);
    return {
      headline: { label: 'Price you can carry', value: { inr: price } },
      tables: [
        {
          title: 'How it is paid',
          rows: [
            { label: 'Loan', cells: [{ inr: loan }] },
            {
              label: 'Monthly instalment',
              cells: [{ inr: emiOf(loan, rate, Math.round(years * 12)) }],
            },
            { label: 'From savings towards the price', cells: [{ inr: price - loan }] },
            { label: 'GST, stamp duty and registration', cells: [{ inr: sheet.total - price }] },
            { label: 'Savings used', cells: [{ inr: sheet.total - loan }], strong: true },
          ],
        },
      ],
      excluded: [
        'Developer charges such as parking and club membership',
        'Money to keep aside for emergencies, moving and interiors',
      ],
      notes: ['A guide only: a bank decides on your age, credit record and job.'],
    };
  },
};
