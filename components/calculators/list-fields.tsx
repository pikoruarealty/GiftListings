'use client';

/** The rows a visitor adds to: developer charges, payment stages. */
import { useId, useState } from 'react';
import { ChevronDown, Plus, Trash2 } from 'lucide-react';
import { AmountField } from '@/components/ui/amount-field';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/fields';
import { SelectField } from '@/components/ui/select-field';
import { SwitchField } from '@/components/ui/switch-field';
import { amount, type ListSpec } from '@/lib/calc/types';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/t';
import { useAffixes } from './affixes';

type Column = ListSpec['columns'][number];
type RowValues = Record<string, string>;

export function ListFields({
  spec,
  rows,
  onChange,
}: {
  spec: ListSpec;
  rows: RowValues[];
  onChange: (rows: RowValues[]) => void;
}) {
  const t = useT();
  const id = useId();
  const affixes = useAffixes();
  const [open, setOpen] = useState<number | null>(null);
  // Rows with more than a name and a figure fold to one line each, opened one at a time.
  const folds = spec.columns.length > 2;
  const figure = spec.columns.find((c) => c.kind === 'number');

  const name = (row: RowValues) => t(row.label || spec.columns[0]!.label);

  function remove(i: number) {
    setOpen(null);
    onChange(rows.filter((_, n) => n !== i));
  }

  function cell(column: Column, row: RowValues, i: number) {
    const label = t(column.label);
    const value = row[column.key] ?? '';
    const change = (v: string) =>
      onChange(rows.map((r, n) => (n === i ? { ...r, [column.key]: v } : r)));
    // In plain rows the first one's labels head the columns.
    const isLabelHidden = !folds && i > 0;
    if (column.kind === 'choice') {
      return (
        <SelectField
          key={column.key}
          label={label}
          value={value}
          onChange={change}
          options={column.options!.map((o) => ({ value: o.value, label: t(o.label) }))}
          className={column.more ? 'col-span-2' : undefined}
        />
      );
    }
    if (column.kind === 'switch') {
      return (
        <div key={column.key} className="col-span-2">
          <SwitchField
            label={label}
            checked={value !== 'no'}
            onChange={(on) => change(on ? 'yes' : 'no')}
          />
        </div>
      );
    }
    if (column.kind === 'number') {
      const unit = column.unit?.(row);
      return (
        <AmountField
          key={column.key}
          label={label}
          isLabelHidden={isLabelHidden}
          value={value}
          onChange={change}
          {...affixes(unit !== 'percent', unit)}
          grouped={unit !== 'percent'}
        />
      );
    }
    return (
      <div key={column.key} className={cn('min-w-0', folds && 'col-span-2')}>
        <TextField
          label={label}
          isLabelHidden={isLabelHidden}
          // The usual names show in the visitor's language until changed.
          value={t(value)}
          onChange={change}
        />
      </div>
    );
  }

  /** The row's figure with its unit, or that it has none yet. */
  function summary(row: RowValues): string {
    const n = figure ? amount(row[figure.key]) : null;
    if (!n) return t('Not added');
    const unit = figure!.unit?.(row);
    const { prefix = '', suffix } = affixes(unit !== 'percent', unit);
    const gap = unit === 'percent' ? '' : ' ';
    return `${prefix}${n.toLocaleString('en-IN')}${suffix ? gap + suffix : ''}`;
  }

  const bin = (row: RowValues, i: number) => (
    <Button
      variant="tertiary"
      size="icon"
      aria-label={t('Remove {name}', { name: name(row) })}
      onClick={() => remove(i)}
    >
      <Trash2 className="size-4" aria-hidden="true" />
    </Button>
  );

  return (
    <fieldset className="flex min-w-0 flex-col">
      <legend className="mb-md text-title-md text-on-surface">{t(spec.title)}</legend>
      <ul
        className={cn(
          folds
            ? 'divide-y divide-outline-variant border-y border-outline-variant'
            : 'flex flex-col gap-sm',
        )}
      >
        {rows.map((row, i) =>
          folds ? (
            <li key={i}>
              <button
                type="button"
                aria-expanded={open === i}
                aria-controls={`${id}-${i}`}
                onClick={() => setOpen(open === i ? null : i)}
                className="flex min-h-[52px] w-full items-center gap-md py-sm text-left text-body-md text-on-surface hover:text-primary focus-visible:outline-offset-[-2px]"
              >
                <span className="min-w-0 flex-1">{name(row)}</span>
                <span
                  className={cn(
                    'shrink-0 text-body-sm tabular-nums',
                    figure && amount(row[figure.key]) ? 'font-semibold' : 'text-on-surface-variant',
                  )}
                >
                  {summary(row)}
                </span>
                <ChevronDown
                  className={cn('size-4 shrink-0', open === i && 'rotate-180')}
                  aria-hidden="true"
                />
              </button>
              {open === i ? (
                <div
                  id={`${id}-${i}`}
                  className="grid grid-cols-2 items-end gap-x-sm gap-y-lg pt-sm pb-lg"
                >
                  {spec.columns.map((c) => cell(c, row, i))}
                  <Button
                    variant="tertiary"
                    className="col-span-2 -ml-sm justify-self-start px-sm"
                    aria-label={t('Remove {name}', { name: name(row) })}
                    onClick={() => remove(i)}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                    {t('Remove')}
                  </Button>
                </div>
              ) : null}
            </li>
          ) : (
            <li key={i} className="grid grid-cols-[minmax(0,1fr)_120px_44px] items-end gap-sm">
              {spec.columns.map((c) => cell(c, row, i))}
              {bin(row, i)}
            </li>
          ),
        )}
      </ul>
      <Button
        variant="secondary"
        className="mt-lg self-start"
        onClick={() => {
          onChange([...rows, { ...spec.blank }]);
          setOpen(rows.length);
        }}
      >
        <Plus className="size-4" aria-hidden="true" />
        {t(spec.addLabel)}
      </Button>
    </fieldset>
  );
}
