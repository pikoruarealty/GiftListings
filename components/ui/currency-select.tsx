'use client';

/** The currency dropdown. Hidden when there is no rate: prices are then in rupees only. */
import { useCurrency } from '@/components/providers/currency-provider';
import { CURRENCIES, CURRENCY_LABEL, type Currency } from '@/lib/money';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/t';

export function CurrencySelect({
  label,
  showLabel = false,
  className,
}: {
  label?: string;
  showLabel?: boolean;
  className?: string;
}) {
  const t = useT();
  const { currency, rates, setCurrency } = useCurrency();
  if (!rates) return null;
  return (
    <label className={cn('flex min-w-0 items-center gap-sm text-label-lg', className)}>
      <span className={showLabel ? 'text-on-surface-variant' : 'sr-only'}>
        {label ? t(label) : t('Currency')}
      </span>
      <select
        value={currency}
        onChange={(e) => setCurrency(e.target.value as Currency)}
        className="min-h-[44px] rounded-md border border-field bg-surface-container-lowest px-md text-body-md whitespace-nowrap text-on-surface hover:border-on-surface"
      >
        {CURRENCIES.map((c) => (
          <option key={c} value={c}>
            {CURRENCY_LABEL[c]}
          </option>
        ))}
      </select>
    </label>
  );
}
