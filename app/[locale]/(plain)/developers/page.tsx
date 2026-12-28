import type { Metadata } from 'next';
import { getDeveloperRepository } from '@/data';
import { BackHeader } from '@/components/layout/back-header';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { LinkRow, LinkRows } from '@/components/ui/link-rows';
import { pageMetadata } from '@/lib/seo/metadata';
import { getT } from '@/i18n/server';

export const generateMetadata = (): Promise<Metadata> =>
  pageMetadata({
    title: 'Developers in GIFT City',
    description: 'Developers with residential and commercial projects in GIFT City, Gandhinagar.',
    path: '/developers',
  });

export default async function DevelopersPage() {
  const repo = getDeveloperRepository();
  const developers = await Promise.all(
    (await repo.list()).map(async (d) => ({
      ...d,
      projectNames: (await repo.listProjects(d.id)).map((p) => p.name),
    })),
  );
  const t = await getT();
  return (
    <>
      <BackHeader title={t('Developers')} backHref="/menu" />
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-xl pt-lg pb-16 lg:px-8 lg:pt-6 lg:pb-24">
        <Breadcrumbs crumbs={[{ name: t('Home'), path: '/' }, { name: t('Developers') }]} />
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only lg:-mt-sm">
          {t('Developers')}
        </h1>
        <LinkRows className="lg:grid lg:grid-cols-2 lg:gap-x-12 lg:divide-y-0 lg:border-b-0 lg:[&>li]:border-b lg:[&>li]:border-outline-variant">
          {developers.map((d) => (
            <LinkRow
              key={d.id}
              href={`/developers/${d.slug}`}
              title={d.name}
              aside={t(d.publishedProjectCount === 1 ? '{count} project' : '{count} projects', {
                count: d.publishedProjectCount,
              })}
              detail={d.projectNames.join(', ')}
            />
          ))}
        </LinkRows>
      </div>
    </>
  );
}
