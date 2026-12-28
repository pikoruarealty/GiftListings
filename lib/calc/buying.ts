/** Price sheet, government charges, and the payment schedule. */
import type { CalcRates } from '@/lib/config/calc-rates';
import { BASIS_LABEL, TAX_LABEL } from './project-charges';
import { RANGE } from './ranges';
import { priceSheet, type Charge, type ChargeBasis, type ChargeTax, type Purchase } from './price';
import { amount, type Calculator, type Field, type Input, type Row, type Words } from './types';

const isHome = (i: Input) => i.values.type !== 'commercial';
const isUnder = (i: Input) => i.values.stage !== 'ready';

const options = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

const unitFields: Field[] = [
  {
    key: 'type',
    label: 'What are you buying?',
    kind: 'choice',
    initial: 'home',
    options: [
      { value: 'home', label: 'Home' },
      { value: 'commercial', label: 'Office or shop' },
    ],
  },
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
];

const buyerFields: Field[] = [
  {
    key: 'buyer',
    label: 'Registered in whose name?',
    kind: 'choice',
    initial: 'other',
    options: [
      { value: 'other', label: 'A man, or jointly' },
      { value: 'woman', label: 'A woman alone' },
    ],
  },
  {
    key: 'shop',
    label: 'Is it in a mostly residential project?',
    kind: 'switch',
    initial: 'no',
    showIf: (i) => !isHome(i) && isUnder(i),
  },
];

const carpetField: Field = {
  key: 'carpet',
  label: 'Carpet area',
  kind: 'number',
  unit: 'sqft',
  optional: true,
  hint: 'Decides the lower GST rate on an affordable home.',
  showIf: (i) => isHome(i) && isUnder(i),
};

function purchaseOf(i: Input, basics: { rate: number; area: number; charges: Charge[] }): Purchase {
  return {
    ratePerSqft: basics.rate,
    areaSqft: basics.area,
    carpetSqft: amount(i.values.carpet),
    commercial: !isHome(i),
    underConstruction: isUnder(i),
    shopInHomes: i.values.shop === 'yes',
    womanBuyer: i.values.buyer === 'woman',
    charges: basics.charges,
  };
}

/** The government's lines, the same on every purchase. */
function taxRows(sheet: ReturnType<typeof priceSheet>, rates: CalcRates, under: boolean): Row[] {
  const onAgreement = (pct: number): Words => ({
    text: '{pct}% of the agreement value',
    values: { pct },
  });
  return [
    {
      label: 'GST',
      cells: [{ inr: sheet.gstOnUnit }],
      note: under
        ? { text: '{pct}% on the unit and charges billed with it', values: { pct: sheet.gstPct } }
        : 'None once the building has its completion certificate',
    },
    ...(sheet.gstOnServices
      ? [
          {
            label: 'GST on services',
            cells: [{ inr: sheet.gstOnServices }],
            note: { text: '{pct}% on services billed apart', values: { pct: rates.gstOtherPct } },
          },
        ]
      : []),
    {
      label: 'Stamp duty',
      cells: [{ inr: sheet.stampDuty }],
      note: onAgreement(rates.stampDutyPct),
    },
    {
      label: 'Registration fee',
      cells: [{ inr: sheet.registration }],
      note: sheet.registrationPct
        ? onAgreement(sheet.registrationPct)
        : 'None when registered in a woman’s name alone',
    },
  ];
}

const tdsNote = (sheet: ReturnType<typeof priceSheet>, rates: CalcRates): Words[] =>
  sheet.tds
    ? [
        {
          text: 'TDS: you keep back {pct}% (₹{amount}) from what you pay the developer and pay it to the government. It is part of the price, not extra.',
          values: { pct: rates.tdsPct, amount: sheet.tds.toLocaleString('en-IN') },
        },
      ]
    : [];

const NOT_COUNTED: Words[] = [
  'Any other charge your developer makes that is not listed here',
  'The government’s jantri value: duty is charged on it when it is higher than your price',
  'Monthly society maintenance and GIFT City’s city-level charges',
  'Loan processing fees and interest',
  'Interiors, furniture and brokerage',
];

/** The usual developer charges, left blank: each developer sets their own. */
const CHARGE_ROWS: Record<string, string>[] = [
  {
    label: 'Preferential location (PLC)',
    basis: 'sqft',
    amount: '',
    tax: 'unit',
    agreement: 'yes',
  },
  { label: 'Floor rise', basis: 'sqft', amount: '', tax: 'unit', agreement: 'yes' },
  { label: 'Parking', basis: 'fixed', amount: '', tax: 'unit', agreement: 'yes' },
  { label: 'Club membership', basis: 'fixed', amount: '', tax: 'unit', agreement: 'yes' },
  {
    label: 'Development and utility charges',
    basis: 'fixed',
    amount: '',
    tax: 'unit',
    agreement: 'yes',
  },
  {
    label: 'Maintenance deposit (refundable)',
    basis: 'fixed',
    amount: '',
    tax: 'none',
    agreement: 'no',
  },
  { label: 'Legal and documentation', basis: 'fixed', amount: '', tax: 'service', agreement: 'no' },
];

const chargesOf = (rows: Record<string, string>[]): Charge[] =>
  rows.map((r) => ({
    label: r.label ?? '',
    basis: (r.basis as ChargeBasis) || 'fixed',
    amount: amount(r.amount),
    tax: (r.tax as ChargeTax) || 'unit',
    inAgreement: r.agreement !== 'no',
  }));

export const priceSheetCalc: Calculator = {
  slug: 'price-sheet',
  title: 'Full price sheet',
  about: 'Rate and size to the final figure, with developer charges, GST, duty and registration.',
  group: 'buy',
  sources: ['duty', 'gst', 'tds'],
  fields: () => [
    ...unitFields,
    { key: 'rate', label: 'Basic rate', kind: 'money', unit: 'perSqft', slider: RANGE.rate },
    {
      key: 'area',
      label: 'Size the rate is charged on',
      kind: 'number',
      unit: 'sqft',
      slider: RANGE.area,
      hint: 'Carpet or super built-up, whichever the quote uses.',
    },
    carpetField,
    ...buyerFields,
  ],
  list: {
    key: 'charges',
    title: 'Developer charges',
    addLabel: 'Add a charge',
    moreLabel: 'GST and agreement',
    initial: CHARGE_ROWS,
    blank: { label: '', basis: 'fixed', amount: '', tax: 'unit', agreement: 'yes' },
    columns: [
      { key: 'label', label: 'Charge', kind: 'text' },
      {
        key: 'amount',
        label: 'Amount',
        kind: 'number',
        unit: (row) =>
          row.basis === 'percent' ? 'percent' : row.basis === 'sqft' ? 'perSqft' : undefined,
      },
      {
        key: 'basis',
        label: 'Charged',
        kind: 'choice',
        options: options(BASIS_LABEL),
      },
      {
        key: 'tax',
        more: true,
        label: 'GST',
        kind: 'choice',
        options: options(TAX_LABEL),
      },
      { key: 'agreement', label: 'In the agreement value', kind: 'switch', more: true },
    ],
  },
  compute(input, rates) {
    const rate = amount(input.values.rate);
    const area = amount(input.values.area);
    if (!rate || !area) return null;
    const sheet = priceSheet(
      purchaseOf(input, { rate, area, charges: chargesOf(input.rows) }),
      rates,
    );
    return {
      headline: { label: 'All-in price', value: { inr: sheet.total } },
      tables: [
        {
          title: 'Paid to the developer',
          rows: [
            {
              label: 'Basic price',
              cells: [{ inr: sheet.basic }],
              note: {
                text: '₹{rate} × {area} sq ft',
                values: { rate: rate.toLocaleString('en-IN'), area: area.toLocaleString('en-IN') },
              },
            },
            ...sheet.charges.map((c) => ({
              label: c.label || 'Other charge',
              cells: [{ inr: c.inr }],
            })),
            { label: 'Before taxes', cells: [{ inr: sheet.toDeveloper }], strong: true },
          ],
        },
        {
          title: 'Paid to the government',
          rows: [
            ...taxRows(sheet, rates, isUnder(input)),
            {
              label: 'Taxes and fees',
              cells: [
                {
                  inr: sheet.gstOnUnit + sheet.gstOnServices + sheet.stampDuty + sheet.registration,
                },
              ],
              strong: true,
            },
          ],
        },
        {
          title: 'Total',
          rows: [
            {
              label: 'Agreement value',
              cells: [{ inr: sheet.agreementValue }],
              note: 'Duty, registration and TDS are worked out on this',
            },
            { label: 'All-in price', cells: [{ inr: sheet.total }], strong: true },
          ],
        },
      ],
      excluded: [
        ...sheet.unpriced.map((label): Words => ({
          text: '{charge}: no figure entered',
          values: { charge: label },
        })),
        ...NOT_COUNTED,
      ],
      notes: tdsNote(sheet, rates),
    };
  },
};

export const taxesCalc: Calculator = {
  slug: 'taxes',
  title: 'Stamp duty, registration and GST',
  about: 'What the government takes on a purchase.',
  group: 'buy',
  sources: ['duty', 'gst', 'tds'],
  fields: () => [
    ...unitFields,
    { key: 'price', label: 'Agreement value', kind: 'money', slider: RANGE.price },
    carpetField,
    ...buyerFields,
  ],
  compute(input, rates) {
    const price = amount(input.values.price);
    if (!price) return null;
    // One square foot at the whole price: the same sums as a full price sheet.
    const sheet = priceSheet(purchaseOf(input, { rate: price, area: 1, charges: [] }), rates);
    const taxes = sheet.gstOnUnit + sheet.stampDuty + sheet.registration;
    return {
      headline: { label: 'Taxes and fees', value: { inr: taxes } },
      tables: [
        {
          title: 'Paid to the government',
          rows: [
            ...taxRows(sheet, rates, isUnder(input)),
            { label: 'Price with taxes', cells: [{ inr: sheet.total }], strong: true },
          ],
        },
      ],
      excluded: NOT_COUNTED,
      notes: tdsNote(sheet, rates),
    };
  },
};

export const scheduleCalc: Calculator = {
  slug: 'payment-schedule',
  title: 'Payment schedule',
  about: 'What falls due at each stage of a construction-linked plan.',
  group: 'buy',
  sources: ['gst', 'tds'],
  fields: (rates) => [
    { key: 'price', label: 'Price before taxes', kind: 'money', slider: RANGE.price },
    {
      key: 'gst',
      label: 'GST on it',
      kind: 'choice',
      initial: String(rates.gstHomePct),
      // Nil once ready; else the home rates, or the office one.
      options: [
        { value: '0', label: 'None' },
        ...[rates.gstAffordablePct, rates.gstHomePct, rates.gstCommercialPct].map((pct) => ({
          value: String(pct),
          label: `${pct}%`,
        })),
      ],
    },
  ],
  list: {
    key: 'stages',
    title: 'Stages, from the developer’s payment plan',
    addLabel: 'Add a stage',
    initial: [
      { label: 'Booking', percent: '' },
      { label: 'Agreement', percent: '' },
      { label: 'Possession', percent: '' },
    ],
    blank: { label: '', percent: '' },
    columns: [
      { key: 'label', label: 'Stage', kind: 'text' },
      { key: 'percent', label: 'Share', kind: 'number', unit: () => 'percent' },
    ],
  },
  compute(input) {
    const price = amount(input.values.price);
    const gst = amount(input.values.gst) ?? 0;
    const stages = input.rows.filter((r) => amount(r.percent));
    if (!price || !stages.length) return null;
    const rows: Row[] = stages.map((r) => {
      const share = (price * amount(r.percent)!) / 100;
      const tax = (share * gst) / 100;
      return {
        label: r.label || 'Stage',
        cells: [{ pct: amount(r.percent)! }, { inr: share }, { inr: tax }, { inr: share + tax }],
      };
    });
    const total = stages.reduce((sum, r) => sum + amount(r.percent)!, 0);
    return {
      tables: [
        {
          title: 'Schedule',
          columns: ['Share', 'To the developer', 'GST', 'Due'],
          rows,
        },
      ],
      notes:
        Math.abs(total - 100) > 0.01
          ? [
              {
                text: 'The stages add up to {pct}%, not 100%.',
                values: { pct: Math.round(total * 100) / 100 },
              },
            ]
          : [],
      excluded: ['Stamp duty and registration, paid when the sale is registered'],
    };
  },
};
