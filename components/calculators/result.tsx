'use client';

/** A calculator's answer: the headline, the figures line by line, and what is left out. */
import { useCurrency } from '@/components/providers/currency-provider';
import { RateNote } from '@/components/ui/money';
import type { Result, Table, Value, Words } from '@/lib/calc/types';
import { formatInteger, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/t';

/** In a narrow panel a table wider than this shows its last column; the rest go under each row's name. */
const FOLDS_OVER = 2;
const folded = (table: Table, column: number) =>
  (table.columns?.length ?? 0) > FOLDS_OVER && column < table.columns!.length - 1;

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

export function useShow() {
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
    <div className="flex flex-col gap-xl">
      {result.headline ? (
        <div>
          <p className="text-label-lg text-on-surface-variant">{t(result.headline.label)}</p>
          <p className="mt-xs text-headline-lg text-on-surface tabular-nums">
            {show(result.headline.value)}
          </p>
          <RateNote />
        </div>
      ) : (
        <RateNote />
      )}

      {result.tables.map((table) => (
        // Wide tables scroll on their own, never the page.
        <div key={table.title} className="@container relative overflow-x-auto">
          <table className="w-full border-collapse text-body-sm text-on-surface">
            <caption className="pb-sm text-left text-title-md">{t(table.title)}</caption>
            {table.columns ? (
              <thead>
                <tr className="text-label-md text-on-surface-variant">
                  <td />
                  {table.columns.map((column, c) => (
                    <th
                      key={column}
                      scope="col"
                      className={cn(
                        'py-xs pl-md text-right align-bottom font-medium',
                        folded(table, c) && '@max-[30rem]:hidden',
                      )}
                    >
                      {t(column)}
                    </th>
                  ))}
                </tr>
              </thead>
            ) : null}
            <tbody>
              {table.rows.map((row, i) => (
                <tr key={i} className="border-t border-outline-variant align-top">
                  <th
                    scope="row"
                    className={`py-[10px] text-left ${row.strong ? 'font-semibold' : 'font-normal'}`}
                  >
                    {say(row.label)}
                    {row.cells.some((_, c) => folded(table, c)) ? (
                      <span className="mt-[2px] block text-label-md font-normal text-on-surface-variant tabular-nums @min-[30rem]:hidden">
                        {row.cells.flatMap((cell, c) =>
                          folded(table, c) ? (
                            <span key={c} className="block">
                              {t(table.columns![c]!)} {show(cell)}
                            </span>
                          ) : (
                            []
                          ),
                        )}
                      </span>
                    ) : null}
                    {row.note ? (
                      <span className="block text-label-md font-normal text-on-surface-variant">
                        {say(row.note)}
                      </span>
                    ) : null}
                  </th>
                  {row.cells.map((cell, c) => (
                    <td
                      key={c}
                      className={cn(
                        'py-[10px] pl-md text-right whitespace-nowrap tabular-nums',
                        row.strong && 'font-semibold',
                        folded(table, c) && '@max-[30rem]:hidden',
                      )}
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
        <ul className="flex flex-col gap-xs text-body-sm text-on-surface">
          {result.notes.map((note, i) => (
            <li key={i}>{say(note)}</li>
          ))}
        </ul>
      ) : null}

      {result.excluded?.length ? (
        <div>
          <h3 className="text-title-sm text-on-surface">{t('Not counted')}</h3>
          <ul className="mt-xs flex list-disc flex-col gap-xs pl-lg text-body-sm text-on-surface-variant">
            {result.excluded.map((line, i) => (
              <li key={i}>{say(line)}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
