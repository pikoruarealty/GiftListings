import type { Metadata } from 'next';
import { getDeveloperRepository } from '@/data';
import { BackHeader } from '@/components/layout/back-header';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { LinkRow, LinkRows } from '@/components/ui/link-rows';
import { monogram } from '@/lib/placeholders';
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
      <div className="mx-auto flex w-full max-w-[960px] flex-col gap-md py-lg lg:px-8 lg:py-xl">
        <Breadcrumbs crumbs={[{ name: t('Home'), path: '/' }, { name: t('Developers') }]} />
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only">
          {t('Developers')}
        </h1>
        <LinkRows>
          {developers.map((d) => (
            <LinkRow
              key={d.id}
              href={`/developers/${d.slug}`}
              icon={monogram(d.name)}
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
