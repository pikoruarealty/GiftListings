'use client';

/** A calculator's answer: the headline, the figures line by line, and what is left out. */
import { useCurrency } from '@/components/providers/currency-provider';
import { RateNote } from '@/components/ui/money';
import type { Result, Value, Words } from '@/lib/calc/types';
import { formatInteger, formatNumber } from '@/lib/format';
import { useT } from '@/i18n/t';

export function useWords() {
  const t = useT();
  return (words: Words): string => {
    if (typeof words === 'string') return t(words);
    // A name inside a line (a charge, say) is translated too when we know it.
    const values = Object.fromEntries(
      Object.entries(words.values).map(([k, v]) => [k, typeof v === 'string' ? t(v) : v]),
    );
    return t(words.text, values);
  };
}

function useShow() {
  const { exact } = useCurrency();
  const say = useWords();
  return (value: Value): string => {
    if ('inr' in value) return exact(value.inr);
    if ('pct' in value) return `${formatNumber(value.pct)}%`;
    if ('sqft' in value) return `${formatInteger(value.sqft)} sq ft`;
    if ('count' in value) return formatNumber(value.count);
    return say(value.words);
  };
}

export function CalculatorResult({ result }: { result: Result }) {
  const t = useT();
  const say = useWords();
  const show = useShow();

  return (
    <div className="flex flex-col gap-lg">
      {result.headline ? (
        <div className="rounded-lg bg-primary-container px-lg py-md text-on-primary-container">
          <p className="text-label-md">{t(result.headline.label)}</p>
          <p className="text-headline-lg tabular-nums">{show(result.headline.value)}</p>
        </div>
      ) : null}
      <RateNote />

      {result.tables.map((table) => (
        // Wide tables scroll on their own, never the page.
        <div key={table.title} className="relative overflow-x-auto">
          <table className="w-full border-collapse text-body-md text-on-surface">
            <caption className="pb-xs text-left text-title-md">{t(table.title)}</caption>
            {table.columns ? (
              <thead>
                <tr className="border-b border-outline-variant text-label-md text-on-surface-variant">
                  <td />
                  {table.columns.map((column) => (
                    <th key={column} scope="col" className="py-xs pl-md text-right font-medium">
                      {t(column)}
                    </th>
                  ))}
                </tr>
              </thead>
            ) : null}
            <tbody>
              {table.rows.map((row, i) => (
                <tr key={i} className="border-b border-outline-variant align-top last:border-b-0">
                  <th
                    scope="row"
                    className={`py-sm text-left ${row.strong ? 'font-bold' : 'font-normal'}`}
                  >
                    {say(row.label)}
                    {row.note ? (
                      <span className="block text-label-md font-normal text-on-surface-variant">
                        {say(row.note)}
                      </span>
                    ) : null}
                  </th>
                  {row.cells.map((cell, c) => (
                    <td
                      key={c}
                      className={`py-sm pl-md text-right whitespace-nowrap tabular-nums ${row.strong ? 'font-bold' : ''}`}
                    >
                      {show(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}

      {result.notes?.length ? (
        <ul className="flex flex-col gap-xs text-body-md text-on-surface">
          {result.notes.map((note, i) => (
            <li key={i}>{say(note)}</li>
          ))}
        </ul>
      ) : null}

      {result.excluded?.length ? (
        <div>
          <h3 className="text-title-sm text-on-surface">{t('Not counted')}</h3>
          <ul className="mt-xs list-disc pl-lg text-body-md text-on-surface-variant">
            {result.excluded.map((line, i) => (
              <li key={i}>{say(line)}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
