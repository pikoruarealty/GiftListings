'use client';

/**
 * Every calculator's screen: what it asks on one side, the answer on the other, worked out as
 * the visitor types. Nothing entered is sent or stored.
 */
import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { WhatsAppLink } from '@/components/project/contact-links';
import { AmountField } from '@/components/ui/amount-field';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/fields';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { SelectField } from '@/components/ui/select-field';
import { Stepper } from '@/components/ui/stepper';
import { SwitchField } from '@/components/ui/switch-field';
import { calculatorBySlug } from '@/lib/calc';
import { amount, type Field, type Input, type ListSpec, type Unit } from '@/lib/calc/types';
import type { CalcRates } from '@/lib/config/calc-rates';
import { formatDate, formatInr } from '@/lib/format';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';
import { CalculatorResult, useWords } from './result';

type Column = ListSpec['columns'][number];

export function CalculatorScreen({
  slug,
  rates,
  prefill,
}: {
  slug: string;
  rates: CalcRates;
  /** Figures already known, from a project page. */
  prefill?: { values?: Record<string, string>; rows?: Record<string, string>[] };
}) {
  const t = useT();
  const say = useWords();
  const calculator = calculatorBySlug(slug)!;
  const fields = calculator.fields(rates);
  const [values, setValues] = useState<Record<string, string>>(() => ({
    ...Object.fromEntries(fields.map((f) => [f.key, f.initial ?? ''])),
    ...prefill?.values,
  }));
  const [rows, setRows] = useState(() => prefill?.rows ?? calculator.list?.initial ?? []);
  const input: Input = { values, rows };
  const result = calculator.compute(input, rates);
  const set = (key: string, value: string) => setValues((v) => ({ ...v, [key]: value }));
  const setRow = (i: number, key: string, value: string) =>
    setRows((all) => all.map((r, n) => (n === i ? { ...r, [key]: value } : r)));

  /** The unit as the box shows it, before or after the figure. */
  function affixes(money: boolean, unit?: Unit) {
    const after: Partial<Record<Unit, string>> = {
      percent: '%',
      sqft: 'sq ft',
      perSqft: t('/ sq ft'),
      monthly: t('/ month'),
      months: t('months'),
      years: t('years'),
    };
    return {
      prefix: money || unit === 'perSqft' ? '₹' : undefined,
      suffix: unit ? after[unit] : undefined,
    };
  }

  function control(field: Field) {
    const value = values[field.key] ?? '';
    const change = (v: string) => set(field.key, v);
    const label = t(field.label);
    const hint = field.hint ? say(field.hint) : null;

    if (field.kind === 'choice') {
      return (
        <div key={field.key} className="flex flex-col gap-xs">
          <span className="text-body-md text-on-surface">{label}</span>
          <SegmentedControl
            label={label}
            value={value}
            onChange={change}
            options={field.options!.map((o) => ({ value: o.value, label: t(o.label) }))}
            className="w-full"
            wrap
          />
          {hint ? <span className="text-body-sm text-on-surface-variant">{hint}</span> : null}
        </div>
      );
    }
    if (field.kind === 'switch') {
      return (
        <SwitchField
          key={field.key}
          label={label}
          description={hint ?? undefined}
          checked={value === 'yes'}
          onChange={(on) => change(on ? 'yes' : 'no')}
        />
      );
    }
    if (field.stepper) {
      return (
        <Stepper
          key={field.key}
          label={label}
          value={value}
          onChange={change}
          {...field.stepper}
          suffix={affixes(false, field.unit).suffix}
        />
      );
    }
    const money = field.kind === 'money';
    const figure = money ? amount(value) : null;
    // A big figure is read back in Lac and Cr, so a missing zero shows.
    const readBack = figure != null && figure >= 100_000 ? localWords(formatInr(figure), t) : null;
    const help = [field.optional ? t('Optional') : null, readBack, hint]
      .filter(Boolean)
      .join(' · ');
    return (
      <AmountField
        key={field.key}
        label={label}
        value={value}
        onChange={change}
        {...affixes(money, field.unit)}
        description={help || undefined}
        slider={field.slider}
        grouped={money || field.unit === 'sqft'}
      />
    );
  }

  function cell(column: Column, row: Record<string, string>, i: number) {
    const label = t(column.label);
    const value = row[column.key] ?? '';
    const change = (v: string) => setRow(i, column.key, v);
    if (column.kind === 'choice') {
      return (
        <SelectField
          key={column.key}
          label={label}
          value={value}
          onChange={change}
          options={column.options!.map((o) => ({ value: o.value, label: t(o.label) }))}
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
          value={value}
          onChange={change}
          {...affixes(unit !== 'percent', unit)}
          grouped={unit !== 'percent'}
        />
      );
    }
    return (
      <div key={column.key} className="col-span-2">
        <TextField
          label={label}
          // The usual names show in the visitor's language until changed.
          value={t(value)}
          onChange={change}
        />
      </div>
    );
  }

  const headline = result?.headline;
  const sources = calculator.sources.map((group) => rates.sources[group]);
  const message = [
    t('Hi, I used the {name} calculator and want to talk about my figures.', {
      name: t(calculator.title),
    }),
    headline && 'inr' in headline.value
      ? `${t(headline.label)}: ₹${Math.round(headline.value.inr).toLocaleString('en-IN')}`
      : null,
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <div className="grid gap-xl lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:items-start">
      <form className="flex flex-col gap-md" onSubmit={(e) => e.preventDefault()} noValidate>
        {fields.filter((f) => f.showIf?.(input) ?? true).map(control)}

        {calculator.list ? (
          <fieldset className="mt-sm flex flex-col">
            <legend className="text-title-md text-on-surface">{t(calculator.list.title)}</legend>
            {rows.map((row, i) => (
              <div
                key={i}
                className="grid grid-cols-2 items-end gap-sm border-b border-outline-variant py-md"
              >
                {calculator.list!.columns.filter((c) => !c.more).map((c) => cell(c, row, i))}
                {calculator.list!.moreLabel ? (
                  <details className="col-span-2">
                    <summary className="flex min-h-[44px] cursor-pointer items-center text-label-lg text-primary">
                      {t(calculator.list!.moreLabel)}
                    </summary>
                    <div className="grid grid-cols-2 items-end gap-sm">
                      {calculator.list!.columns.filter((c) => c.more).map((c) => cell(c, row, i))}
                    </div>
                  </details>
                ) : null}
                <Button
                  variant="tertiary"
                  size="icon"
                  className="col-span-2 justify-self-end"
                  aria-label={t('Remove {name}', { name: t(row.label || 'Charge') })}
                  onClick={() => setRows((all) => all.filter((_, n) => n !== i))}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              </div>
            ))}
            <Button
              variant="secondary"
              className="mt-md self-start"
              onClick={() => setRows((all) => [...all, { ...calculator.list!.blank }])}
            >
              <Plus className="size-4" aria-hidden="true" />
              {t(calculator.list.addLabel)}
            </Button>
          </fieldset>
        ) : null}
      </form>

      <section aria-label={t('Result')} aria-live="polite" className="flex min-w-0 flex-col gap-lg">
        {result ? (
          <CalculatorResult result={result} />
        ) : (
          <p className="rounded-lg bg-surface-container-low px-lg py-xl text-body-md text-on-surface-variant">
            {t('Fill in the figures and the answer shows here.')}
          </p>
        )}

        {sources.length ? (
          <ul className="flex flex-col gap-xs border-t border-outline-variant pt-md text-body-sm text-on-surface-variant">
            {sources.map((source) => (
              <li key={source.url}>
                {t('Source')}:{' '}
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  lang="en"
                  className="underline hover:text-primary"
                >
                  {source.name}
                  <span className="sr-only"> ({t('opens in a new tab')})</span>
                </a>
                {' · '}
                {t('as of {date}', { date: localWords(formatDate(source.checkedOn), t) ?? '' })}
              </li>
            ))}
          </ul>
        ) : null}
        <p className="text-body-sm text-on-surface-variant">
          {t('An estimate to plan with, not a quote, an offer or tax advice.')}
        </p>
        {result ? (
          <div>
            <WhatsAppLink message={message} label="Chat with us" />
          </div>
        ) : null}
      </section>
    </div>
  );
}
