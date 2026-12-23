import type { Metadata } from 'next';
import { getBlockRepository, getDeveloperRepository, getProjectRepository } from '@/data';
import { TabHeader } from '@/components/layout/tab-header';
import { SearchScreen } from '@/components/search/search-screen';
import { pluralise } from '@/lib/format';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = pageMetadata({
  title: 'Search projects',
  description:
    'Search residential and commercial projects across GIFT City by name, block or developer.',
  path: '/search',
});

export default async function SearchPage() {
  const projects = getProjectRepository();
  const [res, com, list, devs, blocks] = await Promise.all([
    projects.listPopularSearches('residential'),
    projects.listPopularSearches('commercial'),
    projects.list({ mode: 'residential', pageSize: 3 }),
    getDeveloperRepository().list(),
    getBlockRepository().listBlocks('residential'),
  ]);
  return (
    <>
      <TabHeader title="Search" />
      <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only lg:mx-auto lg:block lg:w-full lg:max-w-[1280px] lg:px-8 lg:pt-xl">
        Search
      </h1>
      <SearchScreen
        popular={[...res.slice(0, 2), ...com.slice(0, 2)]}
        projects={list.items.map((p) => ({
          label: p.name,
          sublabel: p.block.name,
          href: `/projects/${p.slug}`,
        }))}
        developers={devs.map((d) => ({
          label: d.name,
          sublabel: pluralise(d.publishedProjectCount, 'project'),
          href: `/developers/${d.slug}`,
        }))}
        blocks={blocks
          .filter((b) => b.projectCount > 0)
          .map((b) => ({
            label: b.name,
            sublabel: pluralise(b.projectCount, 'project'),
            href: `/blocks/${b.slug}`,
          }))}
      />
    </>
  );
}
