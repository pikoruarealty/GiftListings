/** Buying against renting, the cost of a rent or lease, and what letting would bring in. */
import { breakEvenPct, buyerAhead, type Stay } from './buy-or-rent';
import { emiOf } from './math';
import { RANGE } from './ranges';
import { amount, type Calculator, type Row, type Words } from './types';

export const buyOrRentCalc: Calculator = {
  slug: 'buy-or-rent',
  title: 'Buy or rent?',
  about: 'How much prices must rise for buying to beat renting the same home.',
  group: 'rent',
  sources: ['duty', 'gst'],
  fields: (rates) => [
    { key: 'price', label: 'Price of the home', kind: 'money', slider: RANGE.price },
    {
      key: 'rent',
      label: 'Rent for a similar home',
      kind: 'money',
      unit: 'monthly',
      slider: RANGE.rent,
    },
    {
      key: 'years',
      label: 'Years you will stay',
      kind: 'number',
      unit: 'years',
      slider: RANGE.years,
      initial: '7',
    },
    {
      key: 'down',
      label: 'Down payment',
      kind: 'number',
      unit: 'percent',
      slider: RANGE.downPayment,
      initial: '20',
    },
    {
      key: 'rate',
      label: 'Interest a year',
      kind: 'number',
      unit: 'percent',
      slider: RANGE.interest,
      initial: String(rates.interestPct),
    },
    {
      key: 'loanYears',
      label: 'Loan period',
      kind: 'number',
      unit: 'years',
      slider: RANGE.years,
      initial: String(rates.loanYears),
    },
    {
      key: 'costs',
      label: 'Taxes and buying costs',
      kind: 'number',
      unit: 'percent',
      slider: RANGE.yearly,
      initial: String(rates.stampDutyPct + rates.registrationPct),
      hint: 'Duty and registration. Add GST if under construction.',
    },
    { key: 'upkeep', label: 'Owner’s upkeep', kind: 'money', unit: 'monthly', optional: true },
    {
      key: 'rise',
      label: 'Rent and upkeep rise a year',
      kind: 'number',
      unit: 'percent',
      slider: RANGE.yearly,
      initial: '5',
    },
    {
      key: 'savings',
      label: 'Return on your savings a year',
      kind: 'number',
      unit: 'percent',
      slider: RANGE.yearly,
      initial: '7',
    },
    {
      key: 'selling',
      label: 'Cost of selling',
      kind: 'number',
      unit: 'percent',
      slider: RANGE.selling,
      initial: '2',
    },
    {
      key: 'deposit',
      label: 'Rent deposit',
      kind: 'number',
      unit: 'months',
      stepper: { min: 0, max: 24 },
      initial: '2',
    },
    {
      key: 'wait',
      label: 'Wait until possession',
      kind: 'number',
      unit: 'months',
      stepper: { min: 0, max: 120 },
      initial: '0',
    },
    {
      key: 'growth',
      label: 'Your own guess of the price rise a year',
      kind: 'number',
      unit: 'percent',
      optional: true,
    },
  ],
  compute({ values }) {
    const price = amount(values.price);
    const rent = amount(values.rent);
    const years = amount(values.years);
    if (!price || !rent || !years || years > 40) return null;
    const or = (key: string, fallback: number) => amount(values[key]) ?? fallback;
    const stay: Stay = {
      price,
      buyingCosts: (price * or('costs', 0)) / 100,
      downPct: Math.min(100, or('down', 20)),
      interestPct: or('rate', 0),
      loanYears: or('loanYears', 20) || 20,
      upkeepMonthly: or('upkeep', 0),
      sellingPct: or('selling', 0),
      rentMonthly: rent,
      depositMonths: or('deposit', 0),
      risePct: or('rise', 0),
      savingsPct: or('savings', 0),
      waitMonths: or('wait', 0),
      years: Math.max(1, Math.round(years)),
    };
    const even = breakEvenPct(stay);
    const horizons = [...new Set([3, 5, 10, 15, stay.years])].sort((a, b) => a - b);
    const rows: Row[] = horizons.map((n) => {
      const pct = breakEvenPct({ ...stay, years: n });
      return {
        label: { text: 'Stay {n} years', values: { n } },
        cells: [pct == null ? { words: 'Out of range' } : { pct: Math.round(pct * 10) / 10 }],
        strong: n === stay.years,
      };
    });
    const guess = amount(values.growth);
    const ahead = guess == null ? null : buyerAhead(stay, guess);
    const verdict: Words[] =
      ahead == null
        ? []
        : [
            {
              text:
                ahead >= 0
                  ? 'At your guess of {pct}% a year, buying leaves you ₹{amount} ahead after {n} years.'
                  : 'At your guess of {pct}% a year, renting leaves you ₹{amount} ahead after {n} years.',
              values: {
                pct: guess!,
                amount: Math.round(Math.abs(ahead)).toLocaleString('en-IN'),
                n: stay.years,
              },
            },
          ];
    return {
      headline: {
        label: 'Prices must rise this much a year for buying to win',
        value: even == null ? { words: 'Out of range' } : { pct: Math.round(even * 10) / 10 },
      },
      tables: [
        {
          title: 'The first month',
          rows: [
            {
              label: 'Monthly instalment',
              cells: [
                {
                  inr: emiOf(
                    price * (1 - stay.downPct / 100),
                    stay.interestPct,
                    stay.loanYears * 12,
                  ),
                },
              ],
            },
            { label: 'Rent', cells: [{ inr: rent }] },
          ],
        },
        { title: 'Rise needed by length of stay', columns: ['A year'], rows },
      ],
      notes: [
        ...verdict,
        'We do not forecast prices. Judge for yourself whether the rise needed is likely.',
      ],
      excluded: ['Income tax on either side', 'Repairs beyond the upkeep you entered'],
    };
  },
};

export const rentCostCalc: Calculator = {
  slug: 'rent-cost',
  title: 'Rent or lease cost',
  about: 'Move-in money and the total over the term, with deposit, upkeep, GST and yearly rise.',
  group: 'rent',
  sources: ['rent'],
  fields: (rates) => [
    {
      key: 'type',
      label: 'What are you taking?',
      kind: 'choice',
      initial: 'commercial',
      options: [
        { value: 'commercial', label: 'Office or shop' },
        { value: 'home', label: 'Home' },
      ],
    },
    { key: 'rent', label: 'Rent', kind: 'money', unit: 'monthly', slider: RANGE.rent },
    { key: 'upkeep', label: 'Maintenance', kind: 'money', unit: 'monthly', optional: true },
    {
      key: 'gst',
      label: 'Landlord charges GST',
      kind: 'switch',
      initial: 'yes',
      hint: {
        text: '{pct}% on rent and maintenance',
        values: { pct: rates.gstCommercialRentPct },
      },
      showIf: (i) => i.values.type !== 'home',
    },
    {
      key: 'deposit',
      label: 'Deposit',
      kind: 'number',
      unit: 'months',
      stepper: { min: 0, max: 24 },
      initial: '3',
    },
    {
      key: 'rise',
      label: 'Rent rise a year',
      kind: 'number',
      unit: 'percent',
      slider: RANGE.yearly,
      initial: '5',
    },
    {
      key: 'years',
      label: 'Term',
      kind: 'number',
      unit: 'years',
      slider: RANGE.years,
      initial: '3',
    },
    {
      key: 'free',
      label: 'Rent-free months to start',
      kind: 'number',
      stepper: { min: 0, max: 24 },
      initial: '0',
    },
  ],
  compute({ values }, rates) {
    const rent = amount(values.rent);
    const years = amount(values.years);
    if (!rent || !years || years > 30) return null;
    const upkeep = amount(values.upkeep) ?? 0;
    const gst = values.type === 'home' || values.gst !== 'yes' ? 0 : rates.gstCommercialRentPct;
    const rise = amount(values.rise) ?? 0;
    const deposit = rent * (amount(values.deposit) ?? 0);
    const free = amount(values.free) ?? 0;
    const months = Math.round(years * 12);
    const rows: Row[] = [];
    let total = 0;
    for (let start = 0; start < months; start += 12) {
      const factor = (1 + rise / 100) ** (start / 12);
      const inYear = Math.min(12, months - start);
      const charged = Math.max(0, start + inYear - Math.max(start, free));
      const rentPaid = rent * factor * charged;
      const upkeepPaid = upkeep * factor * inYear;
      const tax = ((rentPaid + upkeepPaid) * gst) / 100;
      total += rentPaid + upkeepPaid + tax;
      rows.push({
        label: { text: 'Year {n}', values: { n: start / 12 + 1 } },
        cells: [{ inr: rentPaid }, { inr: upkeepPaid }, { inr: tax }],
      });
    }
    const first = (free > 0 ? 0 : rent) + upkeep;
    return {
      headline: { label: 'Cost over the term', value: { inr: total } },
      tables: [
        {
          title: 'To move in',
          rows: [
            { label: 'Deposit, returned at the end', cells: [{ inr: deposit }] },
            { label: 'First month with GST', cells: [{ inr: first * (1 + gst / 100) }] },
            {
              label: 'To move in',
              cells: [{ inr: deposit + first * (1 + gst / 100) }],
              strong: true,
            },
          ],
        },
        { title: 'Year by year', columns: ['Rent', 'Maintenance', 'GST'], rows },
      ],
      excluded: [
        'Fit-out and furniture',
        'Power, water and parking unless in your maintenance figure',
        'Stamp duty on the lease and brokerage',
      ],
    };
  },
};

export const rentalReturnCalc: Calculator = {
  slug: 'rental-return',
  title: 'Rental return',
  about: 'What a property you let would bring in, from your own figures.',
  group: 'rent',
  sources: [],
  fields: () => [
    { key: 'cost', label: 'All-in price paid', kind: 'money', slider: RANGE.price },
    { key: 'rent', label: 'Rent expected', kind: 'money', unit: 'monthly', slider: RANGE.rent },
    { key: 'costs', label: 'Owner’s costs a year', kind: 'money', optional: true },
    {
      key: 'empty',
      label: 'Months empty a year',
      kind: 'number',
      stepper: { min: 0, max: 12 },
      initial: '1',
    },
  ],
  compute({ values }) {
    const cost = amount(values.cost);
    const rent = amount(values.rent);
    if (!cost || !rent) return null;
    const empty = Math.min(12, amount(values.empty) ?? 0);
    const received = rent * (12 - empty);
    const left = received - (amount(values.costs) ?? 0);
    const pct = (n: number) => Math.round((n / cost) * 1000) / 10;
    return {
      headline: { label: 'Net return a year', value: { pct: pct(left) } },
      tables: [
        {
          title: 'In a year',
          rows: [
            { label: 'Rent received', cells: [{ inr: received }] },
            { label: 'Left after costs', cells: [{ inr: left }], strong: true },
            { label: 'Return before costs and empty months', cells: [{ pct: pct(rent * 12) }] },
          ],
        },
      ],
      notes: ['Worked out from your figures. It is not a promise of rent or of value.'],
      excluded: ['Income tax', 'Loan interest', 'Any change in the property’s value'],
    };
  },
};
