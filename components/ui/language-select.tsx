'use client';

/**
 * The language choice. A pick is remembered on the device, and the page is loaded afresh so
 * every part of it, the server's too, changes together.
 */
import { useLocale } from 'next-intl';
import { usePathname } from '@/i18n/navigation';
import { LANGUAGE_COOKIE, LANGUAGE_NAMES, localePath, routing, type Locale } from '@/i18n/routing';
import { useT } from '@/i18n/t';
import { cn } from '@/lib/utils';

const YEAR = 365 * 24 * 60 * 60;

/** Switches the site's language, keeping the page. */
export function useChooseLanguage() {
  const pathname = usePathname();
  return (next: Locale) => {
    document.cookie = `${LANGUAGE_COOKIE}=${next}; path=/; max-age=${YEAR}; samesite=lax`;
    window.location.assign(localePath(next, pathname) + window.location.search);
  };
}

export function LanguageSelect({
  showLabel = false,
  className,
}: {
  showLabel?: boolean;
  className?: string;
}) {
  const locale = useLocale() as Locale;
  const t = useT();
  const choose = useChooseLanguage();

  return (
    <label className={cn('flex min-w-0 items-center gap-sm text-label-lg', className)}>
      <span className={showLabel ? 'text-on-surface-variant' : 'sr-only'}>{t('Language')}</span>
      <select
        value={locale}
        onChange={(e) => choose(e.target.value as Locale)}
        className="min-h-[44px] rounded-md border border-field bg-surface-container-lowest px-md text-body-md whitespace-nowrap text-on-surface hover:border-on-surface"
      >
        {routing.locales.map((code) => (
          <option key={code} value={code} lang={code}>
            {LANGUAGE_NAMES[code]}
          </option>
        ))}
      </select>
    </label>
  );
}
