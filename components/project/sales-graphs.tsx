'use client';

/**
 * One use's agreements as graphs: units booked over time, the rate over time and by size. Each
 * point is a group of units, never one; the same figures are kept as tables for those who ask.
 */
import { useCurrency } from '@/components/providers/currency-provider';
import { useAreaUnit } from '@/components/providers/device-provider';
import { Plot, type PlotMark, type Tick } from '@/components/ui/plot';
import type { RatePoint, UseSales } from '@/data/types';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';
import { niceTicks, shortNumber } from '@/lib/chart';
import {
  areaUnitLabel,
  formatArea,
  formatAreaRange,
  formatDate,
  formatInteger,
  SQFT_PER_SQM,
} from '@/lib/format';
import { MIN_SALES } from '@/lib/rera/sales';
import { everyQuarter, periodAt, rateSeries } from '@/lib/sales';
import { monthName } from '@/lib/updates/describe';

const SYMBOL = { INR: '₹', AED: 'AED ', USD: '$' } as const;

/** The words and axes every graph here shares. */
function useGraphWords(filedOn: string) {
  const t = useT();
  const { money, rate, currency, rates } = useCurrency();
  const [unit] = useAreaUnit();

  const periodName = (period: string) => {
    const [year, quarter] = period.split('-').map(Number);
    if (!quarter) return String(year);
    const month = (n: number) => monthName(`${year}-${String(n).padStart(2, '0')}`, t);
    return `${month(quarter * 3 - 2).replace(/\s*\d{4}$/, '')}–${month(quarter * 3)}`;
  };
  /** The period the filing was sent in stops at its date. */
  const upTo = (period: string): [string, string][] => {
    const [year, quarter] = period.split('-').map(Number);
    const filed = { year: Number(filedOn.slice(0, 4)), month: Number(filedOn.slice(5, 7)) };
    const partly = year === filed.year && (!quarter || quarter === Math.ceil(filed.month / 3));
    return partly ? [[t('Counted up to'), localWords(formatDate(filedOn), t) ?? '']] : [];
  };

  /** A rupee rate per sq ft as the number the axis plots. */
  const shownRate = (perSqft: number) =>
    perSqft *
    (unit === 'sqm' ? SQFT_PER_SQM : 1) *
    (currency === 'INR' || !rates ? 1 : rates[currency]);
  const rateTicks = (points: RatePoint[]): Tick[] => {
    const top = Math.max(...points.map((p) => shownRate(p.highPerSqftInr)));
    return niceTicks(0, top).map((at) => ({
      at,
      label: at ? `${SYMBOL[currency]}${shortNumber(at, currency === 'INR')}` : '0',
    }));
  };
  const rateMark = (p: RatePoint) => ({
    y: shownRate(p.midPerSqftInr),
    low: shownRate(p.lowPerSqftInr),
    high: shownRate(p.highPerSqftInr),
  });
  const rateFigures = (p: RatePoint): [string, string][] => [
    [t('Middle rate'), rate(p.midPerSqftInr, unit)],
    // The unit is said once, by the higher figure.
    [
      t('Middle half'),
      `${rate(p.lowPerSqftInr, unit).split(' / ')[0]} – ${rate(p.highPerSqftInr, unit)}`,
    ],
    [t('Agreements'), formatInteger(p.units)],
  ];
  const words = (text: string | null) => localWords(text ?? '', t);
  return { t, unit, money, rate, words, periodName, upTo, rateTicks, rateMark, rateFigures };
}

/** Whole years along the foot, with room for each first and last point. */
function years(marks: { x: number }[]): { domain: [number, number]; ticks: Tick[] } {
  const first = Math.floor(marks[0]!.x);
  const last = Math.floor(marks.at(-1)!.x);
  return {
    domain: [first, last + 1],
    ticks: Array.from({ length: last - first + 1 }, (_, i) => ({
      at: first + i + 0.5,
      label: String(first + i),
    })),
  };
}

function Graph({
  title,
  note,
  level: Heading,
  children,
}: {
  title: string;
  note: string;
  level: 'h3' | 'h4';
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-sm">
      <div>
        <Heading className="text-title-md text-on-surface">{title}</Heading>
        <p className="max-w-[60ch] text-body-sm text-on-surface-variant">{note}</p>
      </div>
      {children}
    </div>
  );
}

function Table({ caption, head, rows }: { caption: string; head: string[]; rows: string[][] }) {
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full text-left text-body-sm">
        <caption className="py-sm text-left text-title-sm text-on-surface">{caption}</caption>
        <thead>
          <tr className="border-b border-outline-variant text-on-surface-variant">
            {head.map((name, i) => (
              <th
                key={name}
                scope="col"
                className={i ? 'pl-md text-right font-medium' : 'font-medium'}
              >
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {rows.map(([first, ...rest]) => (
            <tr key={first} className="border-b border-outline-variant last:border-b-0">
              <th scope="row" className="py-sm font-normal text-on-surface">
                {first}
              </th>
              {rest.map((cell, i) => (
                <td key={i} className="py-sm pl-md text-right">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SalesGraphs({
  use,
  filedOn,
  level,
}: {
  use: UseSales;
  filedOn: string;
  level: 'h3' | 'h4';
}) {
  const w = useGraphWords(filedOn);
  const { t, unit } = w;

  const quarters = everyQuarter(use.booked);
  const totals = quarters.reduce<number[]>(
    (sums, q) => [...sums, (sums.at(-1) ?? 0) + q.units],
    [],
  );
  const bars: PlotMark[] = quarters.map((q, i) => ({
    x: periodAt(q.quarter),
    y: q.units,
    title: w.periodName(q.quarter),
    figures: [
      [t('Units booked'), formatInteger(q.units)],
      [t('Booked by then'), formatInteger(totals[i]!)],
      ...w.upTo(q.quarter),
    ],
  }));
  const booked = years(bars);
  const unitTicks = niceTicks(0, Math.max(...bars.map((b) => b.y)), 4, true).map((at) => ({
    at,
    label: formatInteger(at),
  }));

  const series = rateSeries(use);
  const line: PlotMark[] = series.map((p) => ({
    x: periodAt(p.period),
    ...w.rateMark(p),
    title: w.periodName(p.period),
    figures: [...w.rateFigures(p), ...w.upTo(p.period)],
  }));
  // One point is not a graph: it is said in words.
  const overTime = line.length > 1 ? years(line) : null;

  const size = (sqft: number) => (unit === 'sqm' ? sqft / SQFT_PER_SQM : sqft);
  const most = Math.max(...use.sizes.map((s) => s.units), 1);
  const dots: PlotMark[] = use.sizes.map((s) => ({
    x: size((s.minSqft + s.maxSqft) / 2),
    ...w.rateMark(s),
    r: 4 + 6 * Math.sqrt(s.units / most),
    title: w.words(formatAreaRange(s.minSqft, s.maxSqft, unit)),
    figures: [...w.rateFigures(s), [t('Middle agreement value'), w.money(s.midTotalInr)]],
  }));
  const sizeAxis = dots.length > 1 ? niceTicks(dots[0]!.x * 0.85, dots.at(-1)!.x * 1.1) : [];

  const only = (of: string, point: { units: number; midPerSqftInr: number }) => (
    <p className="text-body-md text-on-surface">
      {t('{of}: middle rate {rate}, from {count} agreements.', {
        of,
        rate: w.rate(point.midPerSqftInr, unit),
        count: formatInteger(point.units),
      })}
    </p>
  );

  const perUnit = t(
    'Per {unit} of carpet area. The dot is the middle rate; the line through it is where the middle half fell.',
    {
      unit: w.words(areaUnitLabel(unit)),
    },
  );
  const tooFew = (
    <p className="text-body-md text-on-surface-variant">
      {t('Too few agreements to show rates: a point needs {count}.', { count: MIN_SALES })}
    </p>
  );

  return (
    <div className="flex flex-col gap-xl">
      <Graph
        level={level}
        title={t('Units booked over time')}
        note={t('By the date of each agreement.')}
      >
        <Plot
          label={t('Units booked over time')}
          kind="bars"
          marks={bars}
          xDomain={booked.domain}
          xTicks={booked.ticks}
          yTicks={unitTicks}
          barWidth={0.25}
        />
        {use.undated ? (
          <p className="text-body-sm text-on-surface-variant">
            {t('{count} booked units have no agreement date and are not in these graphs.', {
              count: formatInteger(use.undated),
            })}
          </p>
        ) : null}
      </Graph>

      <Graph level={level} title={t('Rate over time')} note={perUnit}>
        {overTime ? (
          <Plot
            label={t('Rate over time')}
            kind="line"
            marks={line}
            xDomain={overTime.domain}
            xTicks={overTime.ticks}
            yTicks={w.rateTicks(series)}
            joinWithin={series[0]!.period.includes('-') ? 0.26 : 1.01}
          />
        ) : series.length ? (
          only(w.periodName(series[0]!.period), series[0]!)
        ) : (
          tooFew
        )}
      </Graph>

      {dots.length > 1 ? (
        <Graph
          level={level}
          title={t('Rate by size')}
          note={t('Agreements of {from} and {to}. A bigger dot means more agreements.', {
            from: use.sizeYears![0],
            to: use.sizeYears![1],
          })}
        >
          <Plot
            label={t('Rate by size')}
            kind="dots"
            marks={dots}
            xDomain={[sizeAxis[0]!, sizeAxis.at(-1)!]}
            xTicks={sizeAxis.map((at) => ({ at, label: formatInteger(at) }))}
            yTicks={w.rateTicks(use.sizes)}
          />
          <p className="text-center text-body-sm text-on-surface-variant">
            {t('Carpet area, {unit}', { unit: w.words(areaUnitLabel(unit)) })}
          </p>
        </Graph>
      ) : dots.length ? (
        <Graph
          level={level}
          title={t('Rate by size')}
          note={t('Agreements of {from} and {to}.', {
            from: use.sizeYears![0],
            to: use.sizeYears![1],
          })}
        >
          {only(dots[0]!.title, use.sizes[0]!)}
        </Graph>
      ) : null}

      <details>
        <summary className="flex min-h-[44px] cursor-pointer items-center text-label-lg text-primary">
          {t('See as table')}
        </summary>
        <div className="flex flex-col gap-lg">
          <Table
            caption={t('Units booked over time')}
            head={[t('Period'), t('Units booked')]}
            rows={use.booked.map((q) => [w.periodName(q.quarter), formatInteger(q.units)])}
          />
          {series.length ? (
            <Table
              caption={t('Rate over time')}
              head={[t('Period'), t('Agreements'), t('Middle rate')]}
              rows={series.map((p) => [
                w.periodName(p.period),
                formatInteger(p.units),
                w.rate(p.midPerSqftInr, unit),
              ])}
            />
          ) : null}
          {use.sizes.length ? (
            <Table
              caption={t('Rate by size')}
              head={[t('Size'), t('Agreements'), t('Middle rate')]}
              rows={use.sizes.map((s) => [
                s.minSqft === s.maxSqft
                  ? w.words(formatArea(s.minSqft, unit))
                  : w.words(formatAreaRange(s.minSqft, s.maxSqft, unit)),
                formatInteger(s.units),
                w.rate(s.midPerSqftInr, unit),
              ])}
            />
          ) : null}
        </div>
      </details>
    </div>
  );
}
