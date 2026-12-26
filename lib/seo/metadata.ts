import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { localePath, routing, type Locale } from '@/i18n/routing';
import { getT } from '@/i18n/server';
import { SITE } from '@/lib/config/site';

/**
 * One place that turns a page's title, description and path into the full head:
 * canonical, the same page in the other languages, Open Graph and Twitter. `metadataBase` is set once in the root layout.
 * Pattern ported from PropCompare (src/lib/seo/metadata.ts).
 */
export interface PageMetaInput {
  title: string;
  description: string;
  /** Path on this site starting with "/", including any query that IS the page. */
  path: string;
  /** Public picture for link previews (path or absolute URL). Must be a raster image. */
  image?: { url: string; alt: string; width?: number; height?: number } | null;
  /** Utility pages: keep out of search results. */
  noindex?: boolean;
  /** With noindex, still let crawlers follow links. */
  follow?: boolean;
}

export async function pageMetadata({
  title,
  description,
  path,
  image,
  noindex = false,
  follow = false,
}: PageMetaInput): Promise<Metadata> {
  const [locale, t] = await Promise.all([getLocale() as Promise<Locale>, getT()]);
  // A title or description with no translation (a project's own) stays in English.
  title = t(title);
  description = t(description);
  const here = localePath(locale, path);
  return {
    title,
    description,
    alternates: {
      canonical: here,
      languages: {
        ...Object.fromEntries(routing.locales.map((l) => [l, localePath(l, path)])),
        'x-default': path,
      },
    },
    ...(noindex ? { robots: { index: false, follow } } : {}),
    openGraph: {
      title,
      description,
      url: here,
      siteName: SITE.name,
      locale: `${locale}_IN`,
      type: 'website',
      ...(image ? { images: [image] } : {}),
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title,
      description,
      ...(image ? { images: [image.url] } : {}),
    },
  };
}
