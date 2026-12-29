'use client';

/** The rows a visitor adds to: developer charges, payment stages. */
import { useId, useState } from 'react';
import { Plus, Settings2, Trash2 } from 'lucide-react';
import { AmountField } from '@/components/ui/amount-field';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/fields';
import { SelectField } from '@/components/ui/select-field';
import { SwitchField } from '@/components/ui/switch-field';
import type { ListSpec } from '@/lib/calc/types';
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
  // Rows with rarely changed settings keep those behind a button; the rest is on the line.
  const extras = spec.columns.filter((c) => c.more);
  const [name, ...figures] = spec.columns.filter((c) => !c.more);

  const nameOf = (row: RowValues) => t(row[name!.key] || name!.label);

  function remove(i: number) {
    setOpen(null);
    onChange(rows.filter((_, n) => n !== i));
  }

  function cell(column: Column, row: RowValues, i: number, isLabelHidden: boolean) {
    const label = column.more ? t(column.label) : `${nameOf(row)}, ${t(column.label)}`;
    const value = row[column.key] ?? '';
    const change = (v: string) =>
      onChange(rows.map((r, n) => (n === i ? { ...r, [column.key]: v } : r)));
    if (column.kind === 'choice') {
      return (
        <SelectField
          key={column.key}
          label={label}
          isLabelHidden={isLabelHidden}
          value={value}
          onChange={change}
          options={column.options!.map((o) => ({ value: o.value, label: t(o.label) }))}
          className={column.more ? 'col-span-full' : undefined}
        />
      );
    }
    if (column.kind === 'switch') {
      return (
        <div key={column.key} className="col-span-full">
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
      const { prefix, suffix } = affixes(unit !== 'percent', unit);
      return (
        <AmountField
          key={column.key}
          label={label}
          isLabelHidden={isLabelHidden}
          value={value}
          onChange={change}
          prefix={prefix}
          // The list beside it already says per sq ft, and the box is narrow.
          suffix={unit === 'perSqft' && extras.length ? undefined : suffix}
          grouped={unit !== 'percent'}
        />
      );
    }
    return (
      <TextField
        key={column.key}
        label={t(column.label)}
        isLabelHidden
        placeholder={t(column.label)}
        // The usual names show in the visitor's language until changed.
        value={t(value)}
        onChange={change}
      />
    );
  }

  const bin = (row: RowValues, i: number) => (
    <Button
      variant="tertiary"
      size="icon"
      className="text-on-surface-variant"
      aria-label={t('Remove {name}', { name: nameOf(row) })}
      onClick={() => remove(i)}
    >
      <Trash2 className="size-4" aria-hidden="true" />
    </Button>
  );

  // Name, figure, how it is charged and the settings button. On phones the name has its own line.
  const line = extras.length
    ? 'grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_44px] items-center gap-x-sm gap-y-xs sm:grid-cols-[minmax(0,1fr)_128px_132px_44px]'
    : 'grid grid-cols-[minmax(0,1fr)_120px_44px] items-center gap-sm';
  const nameCell = extras.length ? 'col-span-full min-w-0 sm:col-span-1' : 'min-w-0';

  return (
    <fieldset className="mt-lg flex min-w-0 flex-col border-t border-outline-variant">
      <legend className="float-left mt-lg mb-md w-full text-title-md text-on-surface">
        {t(spec.title)}
      </legend>
      <div
        aria-hidden="true"
        className={cn(line, 'clear-both mb-xs text-label-md text-on-surface-variant max-sm:hidden')}
      >
        <span>{t(name!.label)}</span>
        {figures.map((c) => (
          <span key={c.key}>{t(c.label)}</span>
        ))}
      </div>
      <ul className={cn('clear-both flex flex-col gap-sm', extras.length && 'max-sm:gap-md')}>
        {rows.map((row, i) => (
          <li key={i} className={line}>
            <div className={nameCell}>
              {extras.length && !row.custom ? (
                <span className="text-label-lg text-on-surface">{nameOf(row)}</span>
              ) : (
                cell(name!, row, i, true)
              )}
            </div>
            {figures.map((c) => cell(c, row, i, true))}
            {extras.length ? (
              <Button
                variant="tertiary"
                size="icon"
                aria-expanded={open === i}
                aria-controls={`${id}-${i}`}
                aria-label={`${nameOf(row)}: ${extras.map((c) => t(c.label)).join(', ')}`}
                title={extras.map((c) => t(c.label)).join(', ')}
                onClick={() => setOpen(open === i ? null : i)}
                className={cn(
                  'text-on-surface-variant',
                  open === i && 'bg-primary-tint text-primary',
                )}
              >
                <Settings2 className="size-4" aria-hidden="true" />
              </Button>
            ) : (
              bin(row, i)
            )}
            {extras.length && open === i ? (
              <div
                id={`${id}-${i}`}
                className="col-span-full grid gap-md rounded-md bg-surface-container-low p-md"
              >
                {extras.map((c) => cell(c, row, i, false))}
                <Button
                  variant="tertiary"
                  className="-ml-sm justify-self-start px-sm"
                  aria-label={t('Remove {name}', { name: nameOf(row) })}
                  onClick={() => remove(i)}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                  {t('Remove')}
                </Button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      <Button
        variant="secondary"
        className="mt-lg self-start"
        onClick={() => onChange([...rows, { ...spec.blank, custom: 'yes' }])}
      >
        <Plus className="size-4" aria-hidden="true" />
        {t(spec.addLabel)}
      </Button>
    </fieldset>
  );
}
