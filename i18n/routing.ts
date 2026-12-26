/**
 * The site's languages. English keeps its plain addresses; Hindi and Gujarati sit under /hi and
 * /gu. Nothing is guessed from the browser, and no cookie is set until a visitor picks one.
 */
import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['en', 'hi', 'gu'],
  defaultLocale: 'en',
  localePrefix: 'as-needed',
  localeDetection: false,
  localeCookie: false,
  // Each page states its own alternates (lib/seo/metadata).
  alternateLinks: false,
});

export type Locale = (typeof routing.locales)[number];

/** Remembers a language the visitor picked, so a plain address opens in it. */
export const LANGUAGE_COOKIE = 'lang';

export const LANGUAGE_NAMES: Record<Locale, string> = {
  en: 'English',
  hi: 'हिन्दी',
  gu: 'ગુજરાતી',
};

/** "/listings" in Hindi is "/hi/listings"; English addresses are unchanged. */
export const localePath = (locale: Locale, path: string): string =>
  locale === routing.defaultLocale ? path : `/${locale}${path === '/' ? '' : path}`;
