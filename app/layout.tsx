// globals.css MUST be the first stylesheet: it declares the cascade-layer order that lets
// Tailwind utilities and Astryx components coexist (see the note at the top of that file).
import './globals.css';
import '@fontsource-variable/open-sans';
import '@fontsource-variable/noto-sans-devanagari';
import '@fontsource-variable/noto-sans-gujarati';
import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale } from 'next-intl/server';
import { AppProviders } from '@/components/providers/app-providers';
import { getT } from '@/i18n/server';
import { SITE } from '@/lib/config/site';
import { getRates } from '@/lib/rates';

// Nothing is pre-built: the footer on every public page reads the database, and the image is built
// where there is none (docs/deployment.md).
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} | GIFT City property listings`, template: `%s | ${SITE.name}` },
  description: SITE.shortDescription,
  applicationName: SITE.name,
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0E5E6F',
};

/*
 * The bar inside our dropdown lists (see the dropdown rules in globals.css). It is here
 * because the CSS optimiser discards this selector as invalid, though Chromium supports it.
 */
const PICKER_SCROLLBAR = `
@media (hover: hover) and (pointer: fine) {
  ::picker(select)::-webkit-scrollbar { width: 12px; }
  ::picker(select)::-webkit-scrollbar-thumb {
    border: solid transparent;
    border-width: 2px 1px 2px 7px;
    border-radius: 9px 3px 3px 9px / 4px;
    background: var(--scrollbar-thumb) padding-box;
  }
  ::picker(select)::-webkit-scrollbar-thumb:hover {
    border-left-width: 1px;
    border-radius: 6px / 7px;
    background: var(--scrollbar-thumb-active) padding-box;
  }
}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [rates, locale, t] = await Promise.all([getRates(), getLocale(), getT()]);
  return (
    <html lang={`${locale}-IN`}>
      <body>
        <style>{PICKER_SCROLLBAR}</style>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-sm focus:left-sm focus:z-[100] focus:rounded-md focus:bg-primary focus:px-lg focus:py-sm focus:text-on-primary"
        >
          {t('Skip to content')}
        </a>
        <NextIntlClientProvider>
          <AppProviders rates={rates}>{children}</AppProviders>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
