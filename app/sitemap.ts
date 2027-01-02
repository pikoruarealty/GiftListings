import type { MetadataRoute } from 'next';
import {
  getArticleRepository,
  getBlockRepository,
  getDeveloperRepository,
  getProjectRepository,
} from '@/data';
import { localePath, routing } from '@/i18n/routing';
import { alertChannels } from '@/lib/alerts/config';
import { CALCULATORS } from '@/lib/calc';
import { visibleGuide } from '@/lib/config/guide';
import { LEGAL_PAGES } from '@/lib/config/legal';
import { absoluteUrl } from '@/lib/seo/site-url';

// Read on request: there is no database when the site is built.
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [projects, developers, blocks, articles] = await Promise.all([
    getProjectRepository().listAllSlugs(),
    getDeveloperRepository().listAllSlugs(),
    getBlockRepository().listAllSlugs(),
    getArticleRepository().list(),
  ]);
  const fixed = [
    '/',
    '/listings',
    '/requirements',
    '/blocks',
    '/developers',
    '/search',
    '/certified',
    '/guide',
    ...visibleGuide().map((entry) => `/guide/${entry.id}`),
    '/units',
    '/news',
    '/news/rules',
    '/events',
    '/articles',
    ...(alertChannels().email ? ['/newsletter'] : []),
    '/calculators',
    ...CALCULATORS.map((c) => `/calculators/${c.slug}`),
  ].map((p) => ({
    url: absoluteUrl(p),
  }));
  const pages: MetadataRoute.Sitemap = [
    ...fixed,
    ...projects.map((p) => ({
      url: absoluteUrl(`/projects/${p.slug}`),
      lastModified: new Date(p.updatedAt),
    })),
    ...developers.map((d) => ({
      url: absoluteUrl(`/developers/${d.slug}`),
      lastModified: new Date(d.updatedAt),
    })),
    ...blocks.map((slug) => ({ url: absoluteUrl(`/blocks/${slug}`) })),
    ...LEGAL_PAGES.map((l) => ({ url: absoluteUrl(`/legal/${l.slug}`) })),
  ];
  // Articles are written in English only: one address each.
  const english: MetadataRoute.Sitemap = articles.map((a) => ({
    url: absoluteUrl(`/articles/${a.slug}`),
    lastModified: new Date(a.updatedOn),
  }));
  // Each page is listed once, with its Hindi and Gujarati addresses beside it.
  const translated = pages.map((page) => {
    const path = new URL(page.url).pathname;
    const languages = Object.fromEntries(
      routing.locales.map((l) => [l, absoluteUrl(localePath(l, path))]),
    );
    return { ...page, alternates: { languages } };
  });
  return [...translated, ...english];
}
