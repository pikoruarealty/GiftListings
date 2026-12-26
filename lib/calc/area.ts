/** Area units, and how much of a quoted size is carpet. */
import { SQFT_PER_SQM } from '@/lib/format';
import { amount, type Calculator, type Row } from './types';

const PER_UNIT: Record<string, number> = { sqft: 1, sqm: SQFT_PER_SQM, sqyd: 9 };

export const areaCalc: Calculator = {
  slug: 'area',
  title: 'Area converter',
  about: 'Square feet, metres and yards (var), and the carpet inside a quoted size.',
  group: 'tools',
  sources: [],
  fields: () => [
    { key: 'area', label: 'Area', kind: 'number' },
    {
      key: 'unit',
      label: 'Unit',
      kind: 'choice',
      initial: 'sqft',
      options: [
        { value: 'sqft', label: 'sq ft' },
        { value: 'sqm', label: 'sq m' },
        { value: 'sqyd', label: 'sq yd (var)' },
      ],
    },
    {
      key: 'carpet',
      label: 'Carpet area inside it, in the same unit',
      kind: 'number',
      optional: true,
    },
    { key: 'rate', label: 'Rate on the full area (₹)', kind: 'money', optional: true },
  ],
  compute({ values }) {
    const area = amount(values.area);
    if (!area) return null;
    const sqft = area * (PER_UNIT[values.unit ?? 'sqft'] ?? 1);
    const round = (n: number) => Math.round(n * 100) / 100;
    const rows: Row[] = [
      { label: 'sq ft', cells: [{ count: round(sqft) }] },
      { label: 'sq m', cells: [{ count: round(sqft / SQFT_PER_SQM) }] },
      { label: 'sq yd (var)', cells: [{ count: round(sqft / 9) }] },
    ];
    const carpet = amount(values.carpet);
    const rate = amount(values.rate);
    const share: Row[] =
      carpet && carpet <= area
        ? [
            { label: 'Carpet share of the area', cells: [{ pct: round((carpet / area) * 100) }] },
            { label: 'Loading over carpet', cells: [{ pct: round((area / carpet - 1) * 100) }] },
            ...(rate
              ? [
                  {
                    label: 'Real rate on carpet, per unit',
                    cells: [{ inr: (rate * area) / carpet }],
                  },
                ]
              : []),
          ]
        : [];
    return {
      tables: [
        { title: 'The same area', rows },
        ...(share.length ? [{ title: 'Carpet and loading', rows: share }] : []),
      ],
    };
  },
};
