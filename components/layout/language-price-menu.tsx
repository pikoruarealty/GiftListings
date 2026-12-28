'use client';

/** Two header controls, language and currency: each icon opens its own list of choices. */
import { Check, Coins, Languages } from 'lucide-react';
import { useLocale } from 'next-intl';
import { useCurrency } from '@/components/providers/currency-provider';
import { useChooseLanguage } from '@/components/ui/language-select';
import { LANGUAGE_NAMES, routing, type Locale } from '@/i18n/routing';
import { useT } from '@/i18n/t';
import { CURRENCIES, CURRENCY_LABEL } from '@/lib/money';

export function LanguagePriceMenu() {
  const t = useT();
  const locale = useLocale() as Locale;
  const chooseLanguage = useChooseLanguage();
  const { currency, rates, setCurrency } = useCurrency();
  return (
    <>
      <IconMenu
        id="header-language"
        label={t('Language')}
        icon={<Languages className="size-5" aria-hidden="true" />}
        value={locale}
        options={routing.locales.map((code) => ({
          value: code,
          label: LANGUAGE_NAMES[code],
          lang: code,
        }))}
        onChoose={chooseLanguage}
      />
      {/* Without a rate, prices are in rupees only: nothing to choose. */}
      {rates ? (
        <IconMenu
          id="header-currency"
          label={t('Currency')}
          icon={<Coins className="size-5" aria-hidden="true" />}
          value={currency}
          options={CURRENCIES.map((c) => ({ value: c, label: CURRENCY_LABEL[c] }))}
          onChoose={setCurrency}
        />
      ) : null}
    </>
  );
}

/**
 * The list opens under its icon; a browser without anchor positioning puts it at the header's
 * right edge.
 */
function IconMenu<T extends string>({
  id,
  label,
  icon,
  value,
  options,
  onChoose,
}: {
  id: string;
  label: string;
  icon: React.ReactNode;
  value: T;
  options: { value: T; label: string; lang?: string }[];
  onChoose: (value: T) => void;
}) {
  const anchor = `--${id}`;
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-label={label}
        title={label}
        style={{ anchorName: anchor }}
        className="inline-flex size-[44px] items-center justify-center rounded-md hover:bg-surface-container-low"
      >
        {icon}
      </button>
      <div
        id={id}
        popover="auto"
        role="group"
        aria-label={label}
        style={{ positionAnchor: anchor }}
        className="inset-auto top-[68px] right-[max(2rem,calc((100vw-1280px)/2+2rem))] m-0 min-w-[10rem] flex-col rounded-lg border border-outline-variant bg-surface-container-lowest p-sm text-on-surface shadow-raised open:flex supports-[position-anchor:--a]:right-[anchor(right)]"
      >
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            lang={o.lang}
            aria-pressed={o.value === value}
            popoverTarget={id}
            popoverTargetAction="hide"
            onClick={() => (o.value === value ? undefined : onChoose(o.value))}
            className="flex min-h-[44px] items-center justify-between gap-lg rounded-md px-md text-body-md whitespace-nowrap hover:bg-surface-container-low aria-pressed:font-semibold"
          >
            {o.label}
            <Check
              className={`size-4 text-primary ${o.value === value ? '' : 'invisible'}`}
              aria-hidden="true"
            />
          </button>
        ))}
      </div>
    </>
  );
}
