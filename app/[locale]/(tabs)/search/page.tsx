import type { Metadata } from 'next';
import { getBlockRepository, getDeveloperRepository, getProjectRepository } from '@/data';
import { TabHeader } from '@/components/layout/tab-header';
import { SearchScreen } from '@/components/search/search-screen';
import { pageMetadata } from '@/lib/seo/metadata';
import { alertChannels } from '@/lib/alerts/config';
import { getT } from '@/i18n/server';
import { localPlace } from '@/i18n/words';

export const generateMetadata = (): Promise<Metadata> =>
  pageMetadata({
    title: 'Search projects',
    description:
      'Search residential and commercial projects across GIFT City by name, block or developer.',
    path: '/search',
  });

const LISTED = 6;

export default async function SearchPage() {
  const projects = getProjectRepository();
  const [res, com, list, devs, blocks] = await Promise.all([
    projects.listPopularSearches('residential'),
    projects.listPopularSearches('commercial'),
    projects.list({ mode: 'residential', pageSize: LISTED }),
    getDeveloperRepository().list(),
    getBlockRepository().listBlocks('residential'),
  ]);
  // Names to start from; typing finds the rest.
  const builders = [...devs]
    .sort((a, b) => b.publishedProjectCount - a.publishedProjectCount)
    .slice(0, LISTED);
  const t = await getT();
  const count = (n: number) => t(n === 1 ? '{count} project' : '{count} projects', { count: n });
  return (
    <>
      <TabHeader title={t('Search')} />
      <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only lg:mx-auto lg:block lg:w-full lg:max-w-[1280px] lg:px-8 lg:pt-xl">
        {t('Search')}
      </h1>
      <SearchScreen
        channels={alertChannels()}
        popular={[...res.slice(0, 2), ...com.slice(0, 2)]}
        projects={list.items.map((p) => ({
          label: p.name,
          sublabel: localPlace(p.block.name, t),
          href: `/projects/${p.slug}`,
        }))}
        developers={builders.map((d) => ({
          label: d.name,
          sublabel: count(d.publishedProjectCount),
          href: `/developers/${d.slug}`,
        }))}
        blocks={blocks
          .filter((b) => b.projectCount > 0)
          .map((b) => ({
            label: localPlace(b.name, t),
            sublabel: count(b.projectCount),
            href: `/blocks/${b.slug}`,
          }))}
      />
    </>
  );
}
