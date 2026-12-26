import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getProjectRepository } from '@/data';
import { GalleryView } from '@/components/gallery/gallery-view';
import { BackHeader } from '@/components/layout/back-header';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { EmptyState } from '@/components/ui/empty-state';
import { galleryGroups } from '@/lib/gallery';
import { pageMetadata } from '@/lib/seo/metadata';
import { getT } from '@/i18n/server';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = await getProjectRepository().getBySlug((await params).slug);
  return project
    ? pageMetadata({
        title: `${project.name} gallery`,
        description: `Photos and plans of ${project.name} in ${project.block.name}, GIFT City.`,
        path: `/projects/${project.slug}/gallery`,
      })
    : {};
}

// No tab bar here: this lives in the (plain) route group.
export default async function GalleryPage({ params }: Props) {
  const project = await getProjectRepository().getBySlug((await params).slug);
  if (!project) notFound();
  const groups = galleryGroups(project.media);

  const t = await getT();
  return (
    <>
      <BackHeader
        title={t('{name} gallery', { name: project.name })}
        backHref={`/projects/${project.slug}`}
      />
      <div className="mx-auto flex w-full max-w-[1280px] flex-col lg:gap-lg lg:px-8 lg:py-lg">
        <Breadcrumbs
          crumbs={[
            { name: t('Home'), path: '/' },
            { name: project.name, path: `/projects/${project.slug}` },
            { name: t('Gallery') },
          ]}
        />
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only">
          {t('{name} gallery', { name: project.name })}
        </h1>
        {groups.length ? (
          <GalleryView groups={groups} />
        ) : (
          <EmptyState title={t('No photos uploaded')} className="m-lg lg:m-0" />
        )}
      </div>
    </>
  );
}
