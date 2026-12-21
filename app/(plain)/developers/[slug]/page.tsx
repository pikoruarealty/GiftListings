import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getDeveloperRepository } from '@/data';
import { BackHeader } from '@/components/layout/back-header';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { ProjectCard } from '@/components/ui/project-card';
import { pageMetadata } from '@/lib/seo/metadata';

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getDeveloperRepository().listAllSlugs()).map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const dev = await getDeveloperRepository().getBySlug((await params).slug);
  if (!dev) return {};
  return pageMetadata({
    title: `${dev.name} projects in GIFT City`,
    description: dev.about ?? `Projects by ${dev.name} in GIFT City, Gandhinagar.`,
    path: `/developers/${dev.slug}`,
  });
}

// Phase 1 scaffold. The full Developer page is Phase 2C.
export default async function DeveloperPage({ params }: Props) {
  const repo = getDeveloperRepository();
  const dev = await repo.getBySlug((await params).slug);
  if (!dev) notFound();
  const projects = await repo.listProjects(dev.id);
  return (
    <>
      <BackHeader title={dev.name} backHref="/developers" />
      <div className="mx-auto w-full max-w-[1280px] px-lg py-xl lg:px-8">
        <Breadcrumbs
          crumbs={[
            { name: 'Home', path: '/' },
            { name: 'Developers', path: '/developers' },
            { name: dev.name },
          ]}
        />
        <h1 className="mt-md text-headline-lg text-on-surface">{dev.name}</h1>
        {dev.about ? (
          <p className="mt-xs text-body-md text-on-surface-variant">{dev.about}</p>
        ) : null}
        <div className="mt-lg grid gap-md lg:grid-cols-3 sm:grid-cols-2">
          {projects.map((p) => (
            <ProjectCard
              key={p.id}
              project={p}
              mode={p.projectType === 'residential' ? 'residential' : 'commercial'}
            />
          ))}
        </div>
      </div>
    </>
  );
}
