'use client';

/** Rupee amounts, shown in the visitor's currency. Server pages pass the rupees. */
import { useCurrency } from '@/components/providers/currency-provider';
import { formatDate } from '@/lib/format';
import { monthlyLine } from '@/lib/project';
import type { Mode, ProjectSummary } from '@/data/types';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';

export function Money({ inr }: { inr: number }) {
  const { money } = useCurrency();
  return <>{money(inr)}</>;
}

/** "₹1.12 Cr – ₹1.68 Cr", one figure when equal, "Price on request" when neither is known. */
export function MoneyRange({ min, max }: { min: number | null; max: number | null }) {
  const { range } = useCurrency();
  return <>{range(min, max)}</>;
}

/** A card's one monthly line: "Rent ₹28,000 – ₹48,000 / month". */
export function Monthly({
  project,
  mode,
}: {
  project: Pick<ProjectSummary, 'offerModes' | 'monthly'>;
  mode: Mode;
}) {
  const { range } = useCurrency();
  const t = useT();
  return <>{monthlyLine(project, mode, range, t)}</>;
}

/** Says a converted price is only a guide. Nothing while prices show in rupees. */
export function RateNote({ className }: { className?: string }) {
  const { currency, rates } = useCurrency();
  const t = useT();
  if (currency === 'INR' || !rates) return null;
  return (
    <p className={cn('text-label-md text-on-surface-variant', className)}>
      {t('Approximate, converted from ₹ at rates of {date}. The price is set in ₹.', {
        date: localWords(formatDate(rates.asOf), t) ?? '',
      })}{' '}
      <a
        href="https://www.exchangerate-api.com"
        target="_blank"
        rel="noopener noreferrer"
        className="text-primary underline"
      >
        Rates By Exchange Rate API
      </a>
    </p>
  );
}
