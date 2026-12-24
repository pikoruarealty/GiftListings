import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import { getDeveloperRepository } from '@/data';
import { BackHeader } from '@/components/layout/back-header';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { buttonVariants } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ProjectCard } from '@/components/ui/project-card';
import { monogram } from '@/lib/placeholders';
import { projectPageMode } from '@/lib/rules';
import { pageMetadata } from '@/lib/seo/metadata';
import type { ProjectSummary } from '@/data/types';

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

/** Only kinds the developer actually has get a heading. */
function byKind(projects: ProjectSummary[]) {
  return [
    { title: 'Residential', items: projects.filter((p) => p.projectType === 'residential') },
    { title: 'Mixed use', items: projects.filter((p) => p.projectType === 'mixed') },
    {
      title: 'Commercial',
      items: projects.filter((p) => !['residential', 'mixed'].includes(p.projectType)),
    },
  ].filter((group) => group.items.length);
}

export default async function DeveloperPage({ params }: Props) {
  const repo = getDeveloperRepository();
  const dev = await repo.getBySlug((await params).slug);
  if (!dev) notFound();
  const groups = byKind(await repo.listProjects(dev.id));

  return (
    <>
      <BackHeader title={dev.name} backHref="/developers" />
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-xl py-lg lg:px-8 lg:py-xl">
        <div className="flex flex-col gap-md px-lg lg:px-0">
          <Breadcrumbs
            crumbs={[
              { name: 'Home', path: '/' },
              { name: 'Developers', path: '/developers' },
              { name: dev.name },
            ]}
          />
          <div className="flex items-start gap-md">
            <span className="inline-flex size-[56px] shrink-0 items-center justify-center rounded-full bg-primary-tint text-title-lg text-primary">
              {monogram(dev.name)}
            </span>
            <div className="max-w-[40rem] min-w-0">
              <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only">
                {dev.name}
              </h1>
              {dev.about ? <p className="text-body-md text-on-surface">{dev.about}</p> : null}
              {dev.website ? (
                <a
                  href={dev.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({ variant: 'tertiary', className: '-ml-lg' })}
                >
                  <ExternalLink className="size-4" aria-hidden="true" />
                  Website<span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : null}
            </div>
          </div>
        </div>

        {groups.length ? (
          groups.map((group, g) => (
            <section key={group.title} className="flex flex-col gap-md px-lg lg:px-0">
              <h2 className="flex items-baseline gap-sm text-headline-md text-on-surface">
                {group.title}
                <span className="text-label-md text-on-surface-variant">{group.items.length}</span>
              </h2>
              <div className="grid gap-md sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((p, i) => (
                  <ProjectCard
                    key={p.id}
                    project={p}
                    mode={projectPageMode(p.projectType)}
                    priority={g === 0 && i === 0}
                  />
                ))}
              </div>
            </section>
          ))
        ) : (
          <EmptyState title="No projects listed yet" className="mx-lg lg:mx-0" />
        )}
      </div>
    </>
  );
}
