import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getProjectRepository } from '@/data';
import { BackHeader } from '@/components/layout/back-header';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { ProjectImage } from '@/components/ui/project-image';
import { SaveButton } from '@/components/ui/save-button';
import { pageMetadata } from '@/lib/seo/metadata';

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getProjectRepository().listAllSlugs()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = await getProjectRepository().getBySlug((await params).slug);
  if (!project) return {};
  return pageMetadata({
    title: project.seoTitle ?? `${project.name}, ${project.block.name}`,
    description:
      project.seoDescription ??
      `${project.name} by ${project.developer.name} in ${project.block.name}, GIFT City.`,
    path: `/projects/${project.slug}`,
  });
}

// Phase 1 scaffold. The full Project detail (all sections, sticky bar, lead sheet) is Phase 2B.
// No tab bar here: this lives in the (plain) route group.
export default async function ProjectPage({ params }: Props) {
  const project = await getProjectRepository().getBySlug((await params).slug);
  if (!project) notFound();
  return (
    <>
      <BackHeader
        title={project.name}
        backHref="/listings"
        actions={<SaveButton projectId={project.id} projectName={project.name} tone="plain" />}
      />
      <div className="mx-auto w-full max-w-[1280px] px-lg py-lg lg:px-8">
        <Breadcrumbs
          crumbs={[
            { name: 'Home', path: '/' },
            { name: 'Listings', path: '/listings' },
            { name: project.name },
          ]}
        />
        <h1 className="mt-md text-headline-lg text-on-surface">{project.name}</h1>
        <p className="text-body-md text-on-surface-variant">
          {project.developer.name} · {project.block.name}
        </p>
        <ProjectImage
          media={project.heroImage}
          alt={project.name}
          ratio="3 / 2"
          sizes="(min-width: 1024px) 720px, 100vw"
          priority
          showImpressionLabel
          className="mt-lg rounded-lg"
        />
      </div>
    </>
  );
}
