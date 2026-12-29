'use client';

/**
 * Every calculator's screen: what it asks on one side, the answer on the other, worked out as
 * the visitor types. Nothing entered is sent or stored.
 */
import { useState } from 'react';
import { ArrowDown } from 'lucide-react';
import { WhatsAppLink } from '@/components/project/contact-links';
import { AmountField } from '@/components/ui/amount-field';
import { buttonVariants } from '@/components/ui/button';
import { DisclaimerLine } from '@/components/ui/disclaimer-line';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Stepper } from '@/components/ui/stepper';
import { SwitchField } from '@/components/ui/switch-field';
import { calculatorBySlug } from '@/lib/calc';
import { amount, type Field, type Input } from '@/lib/calc/types';
import type { CalcRates } from '@/lib/config/calc-rates';
import { formatDate, formatInr } from '@/lib/format';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';
import { useAffixes } from './affixes';
import { ListFields } from './list-fields';
import { CalculatorResult, useShow, useWords } from './result';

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
  const show = useShow();
  const affixes = useAffixes();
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

  function control(field: Field) {
    const value = values[field.key] ?? '';
    const change = (v: string) => set(field.key, v);
    const label = t(field.label);
    const hint = field.hint ? say(field.hint) : null;

    if (field.kind === 'choice') {
      return (
        <div key={field.key} className="flex flex-col gap-sm">
          <span className="text-label-lg text-on-surface">{label}</span>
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
    <div className="mt-xl grid gap-10 lg:mt-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-12 xl:gap-16">
      <div className="min-w-0">
        <form className="flex flex-col gap-xl" onSubmit={(e) => e.preventDefault()} noValidate>
          {fields.filter((f) => f.showIf?.(input) ?? true).map(control)}
          {calculator.list ? (
            <ListFields spec={calculator.list} rows={rows} onChange={setRows} />
          ) : null}
        </form>

        {/* Phones: the answer is below the form, so its main figure follows along. */}
        {headline ? (
          <div className="sticky bottom-0 z-30 -mx-5 mt-xl flex items-center justify-between gap-md border-t border-outline-variant bg-surface-container-lowest px-5 py-sm pb-[max(env(safe-area-inset-bottom),8px)] lg:hidden">
            <p className="min-w-0">
              <span className="block truncate text-label-md text-on-surface-variant">
                {t(headline.label)}
              </span>
              <span className="block text-title-md text-on-surface tabular-nums">
                {show(headline.value)}
              </span>
            </p>
            <a href="#result" className={buttonVariants({ variant: 'secondary' })}>
              <ArrowDown className="size-4" aria-hidden="true" />
              {t('Details')}
            </a>
          </div>
        ) : null}
      </div>

      <section
        id="result"
        aria-label={t('Result')}
        aria-live="polite"
        className="relative flex min-w-0 scroll-mt-[72px] flex-col gap-xl rounded-lg border border-outline-variant p-5 lg:sticky lg:top-[92px] lg:max-h-[calc(100dvh-108px)] lg:overflow-y-auto lg:p-6"
      >
        {result ? (
          <>
            <CalculatorResult result={result} />
            <WhatsAppLink message={message} label="Chat with us" className="self-start" />
          </>
        ) : (
          <p className="text-body-md text-on-surface">
            {t('Fill in the figures and the answer shows here.')}
          </p>
        )}

        <div className="flex flex-col gap-xs border-t border-outline-variant pt-lg text-label-md text-on-surface-variant">
          <DisclaimerLine
            text={t(
              'An estimate to plan with, not a quote, an offer, or tax or investment advice.',
            )}
            newTab
            className="text-label-md"
          />
          {sources.map((source) => (
            <p key={source.url}>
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
              , {t('as of {date}', { date: localWords(formatDate(source.checkedOn), t) ?? '' })}
            </p>
          ))}
        </div>
      </section>
    </div>
  );
}
