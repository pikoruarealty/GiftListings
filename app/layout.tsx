// globals.css MUST be the first stylesheet: it declares the cascade-layer order that lets
// Tailwind utilities and Astryx components coexist (see the note at the top of that file).
import './globals.css';
import '@fontsource-variable/open-sans';
import type { Metadata, Viewport } from 'next';
import { AppProviders } from '@/components/providers/app-providers';
import { SITE } from '@/lib/config/site';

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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-sm focus:left-sm focus:z-[100] focus:rounded-md focus:bg-primary focus:px-lg focus:py-sm focus:text-on-primary"
        >
          Skip to content
        </a>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
