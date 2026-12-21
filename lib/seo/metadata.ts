import type { Metadata } from 'next';
import { SITE } from '@/lib/config/site';

/**
 * One place that turns a page's title, description and path into the full head:
 * canonical, Open Graph and Twitter. `metadataBase` is set once in the root layout.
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

export function pageMetadata({
  title,
  description,
  path,
  image,
  noindex = false,
  follow = false,
}: PageMetaInput): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    ...(noindex ? { robots: { index: false, follow } } : {}),
    openGraph: {
      title,
      description,
      url: path,
      siteName: SITE.name,
      locale: 'en_IN',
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
