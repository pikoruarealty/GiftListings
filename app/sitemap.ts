import type { MetadataRoute } from 'next';
import { getBlockRepository, getDeveloperRepository, getProjectRepository } from '@/data';
import { LEGAL_PAGES } from '@/lib/config/legal';
import { absoluteUrl } from '@/lib/seo/site-url';

// Read on request: there is no database when the site is built.
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [projects, developers, blocks] = await Promise.all([
    getProjectRepository().listAllSlugs(),
    getDeveloperRepository().listAllSlugs(),
    getBlockRepository().listAllSlugs(),
  ]);
  const fixed = [
    '/',
    '/listings',
    '/blocks',
    '/developers',
    '/search',
    '/certified',
    '/events',
  ].map((p) => ({
    url: absoluteUrl(p),
  }));
  return [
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
}
