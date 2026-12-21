import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getProjectRepository } from '@/data';
import { BackHeader } from '@/components/layout/back-header';
import { ProjectImage } from '@/components/ui/project-image';
import { pageMetadata } from '@/lib/seo/metadata';

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getProjectRepository().listAllSlugs()).map((p) => ({ slug: p.slug }));
}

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

// Phase 1 scaffold. Gallery by category with a viewer is Phase 2B. No tab bar here.
export default async function GalleryPage({ params }: Props) {
  const project = await getProjectRepository().getBySlug((await params).slug);
  if (!project) notFound();
  const photos = project.media.filter((m) => m.kind === 'photo');
  return (
    <>
      <BackHeader title={`${project.name} gallery`} backHref={`/projects/${project.slug}`} />
      <div className="mx-auto w-full max-w-[1280px] px-lg py-lg lg:px-8">
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only">
          {project.name} gallery
        </h1>
        <div className="grid gap-md lg:mt-lg lg:grid-cols-3 sm:grid-cols-2">
          {photos.map((m) => (
            <ProjectImage
              key={m.id}
              media={m}
              alt={m.title}
              sizes="(min-width: 1024px) 400px, 100vw"
              className="rounded-lg"
            />
          ))}
        </div>
      </div>
    </>
  );
}
