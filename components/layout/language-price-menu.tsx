'use client';

/** Two header controls, language and currency: each icon opens its own list of choices. */
import { Check } from 'lucide-react';
import { useLocale } from 'next-intl';
import { useCurrency } from '@/components/providers/currency-provider';
import { useChooseLanguage } from '@/components/ui/language-select';
import { LANGUAGE_NAMES, routing, type Locale } from '@/i18n/routing';
import { useT } from '@/i18n/t';
import { CURRENCIES, CURRENCY_LABEL, type Currency } from '@/lib/money';

/** What the header shows for the choice in force. */
const LANGUAGE_MARK: Record<Locale, string> = { en: 'EN', hi: 'HI', gu: 'GU' };
const CURRENCY_MARK: Record<Currency, string> = { INR: '₹', AED: 'د.إ', USD: '$' };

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
        face={LANGUAGE_MARK[locale]}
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
          face={CURRENCY_MARK[currency]}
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
  face,
  value,
  options,
  onChoose,
}: {
  id: string;
  label: string;
  /** What the button shows: the choice in force. */
  face: React.ReactNode;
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
        aria-label={`${label}: ${options.find((o) => o.value === value)?.label}`}
        title={label}
        style={{ anchorName: anchor }}
        className="inline-flex h-[44px] min-w-[44px] items-center justify-center gap-xs rounded-md px-sm text-label-lg hover:bg-surface-container-low"
      >
        {face}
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
