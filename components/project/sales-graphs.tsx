'use client';

/**
 * One use's agreements as graphs: units booked over time, and the rate, switched between over time
 * and by size. Each point is a group of units, never one; the same figures are kept as tables.
 */
import { useState } from 'react';
import { useCurrency } from '@/components/providers/currency-provider';
import { useAreaUnit } from '@/components/providers/device-provider';
import { Plot, type PlotMark, type Tick } from '@/components/ui/plot';
import { SegmentedControl } from '@/components/ui/segmented-control';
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
    const top = Math.max(...points.map((p) => shownRate(p.midPerSqftInr)));
    return niceTicks(0, top).map((at) => ({
      at,
      label: at ? `${SYMBOL[currency]}${shortNumber(at, currency === 'INR')}` : '0',
    }));
  };
  const rateMark = (p: RatePoint) => ({ y: shownRate(p.midPerSqftInr) });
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
  aside,
  children,
}: {
  title: string;
  note: string;
  level: 'h3' | 'h4';
  /** A control that changes what is drawn. */
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-sm">
      <div className="flex flex-wrap items-center justify-between gap-md">
        <Heading className="text-title-md text-on-surface">{title}</Heading>
        {aside}
      </div>
      <p className="max-w-[60ch] text-body-sm text-on-surface-variant">{note}</p>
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
  const [by, setBy] = useState<'time' | 'size'>('time');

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
  // Sizes are separate groups, not a scale: a column each, named by the middle of the group.
  const columns: PlotMark[] = use.sizes.map((s, i) => ({
    x: i,
    ...w.rateMark(s),
    title: w.words(formatAreaRange(s.minSqft, s.maxSqft, unit)),
    figures: [...w.rateFigures(s), [t('Middle agreement value'), w.money(s.midTotalInr)]],
  }));

  const only = (of: string, point: { units: number; midPerSqftInr: number }) => (
    <p className="text-body-md text-on-surface">
      {t('{of}: middle rate {rate}, from {count} agreements.', {
        of,
        rate: w.rate(point.midPerSqftInr, unit),
        count: formatInteger(point.units),
      })}
    </p>
  );

  const words = { unit: w.words(areaUnitLabel(unit)) };
  const tooFew = (
    <p className="text-body-md text-on-surface-variant">
      {t('Too few agreements to show rates: a point needs {count}.', { count: MIN_SALES })}
    </p>
  );
  // The switch shows where there is something to draw either way.
  const both = series.length > 0 && columns.length > 0;
  const view = both ? by : series.length ? 'time' : 'size';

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

      <Graph
        level={level}
        title={t(view === 'time' ? 'Rate over time' : 'Rate by size')}
        aside={
          both ? (
            <SegmentedControl
              label={t('Show rate')}
              options={[
                { value: 'time', label: t('Over time') },
                { value: 'size', label: t('By size') },
              ]}
              value={view}
              onChange={setBy}
            />
          ) : null
        }
        note={
          view === 'time'
            ? t(
                'Middle rate per {unit} of carpet area. The line joins the periods with {count} or more agreements.',
                { ...words, count: MIN_SALES },
              )
            : columns.length
              ? t('Middle rate per {unit} of carpet area, by agreements of {from} and {to}.', {
                  ...words,
                  from: use.sizeYears![0],
                  to: use.sizeYears![1],
                })
              : ''
        }
      >
        {view === 'time' ? (
          overTime ? (
            <Plot
              key="time"
              label={t('Rate over time')}
              kind="area"
              marks={line}
              xDomain={overTime.domain}
              xTicks={overTime.ticks}
              yTicks={w.rateTicks(series)}
            />
          ) : series.length ? (
            only(w.periodName(series[0]!.period), series[0]!)
          ) : (
            tooFew
          )
        ) : columns.length > 1 ? (
          <>
            <Plot
              key="size"
              label={t('Rate by size')}
              kind="bars"
              marks={columns}
              xDomain={[-0.5, columns.length - 0.5]}
              xTicks={use.sizes.map((s, i) => ({
                at: i,
                label: formatInteger(size((s.minSqft + s.maxSqft) / 2)),
              }))}
              yTicks={w.rateTicks(use.sizes)}
              barWidth={0.6}
            />
            <p className="text-center text-body-sm text-on-surface-variant">
              {t('Carpet area, {unit}, the middle of each group', words)}
            </p>
          </>
        ) : (
          only(columns[0]!.title, use.sizes[0]!)
        )}
      </Graph>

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
