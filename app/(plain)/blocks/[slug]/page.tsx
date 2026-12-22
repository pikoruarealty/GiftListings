import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getBlockRepository } from '@/data';
import { BackHeader } from '@/components/layout/back-header';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { ProjectCard } from '@/components/ui/project-card';
import { parseMode } from '@/lib/rules';
import { pageMetadata } from '@/lib/seo/metadata';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ mode?: string }> };

export async function generateStaticParams() {
  return (await getBlockRepository().listAllSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const block = await getBlockRepository().getBySlug(slug, 'residential');
  if (!block) return {};
  return pageMetadata({
    title: `${block.name}, GIFT City`,
    description: `Projects in ${block.name}, GIFT City, Gandhinagar.`,
    path: `/blocks/${block.slug}`,
  });
}

// Phase 1 scaffold. The block page with its map position is Phase 2C.
export default async function BlockPage({ params, searchParams }: Props) {
  const asked = (await searchParams).mode;
  const repo = getBlockRepository();
  const block = await repo.getBySlug((await params).slug, parseMode(asked));
  if (!block) notFound();
  // Without a chosen mode, a block with only commercial projects shows those, not nothing.
  let mode = parseMode(asked);
  let projects = await repo.listProjects(block.id, mode);
  if (!asked && !projects.length) {
    mode = 'commercial';
    projects = await repo.listProjects(block.id, mode);
  }
  return (
    <>
      <BackHeader title={block.name} backHref="/blocks" />
      <div className="mx-auto w-full max-w-[1280px] px-lg py-xl lg:px-8">
        <Breadcrumbs
          crumbs={[
            { name: 'Home', path: '/' },
            { name: 'Blocks', path: '/blocks' },
            { name: block.name },
          ]}
        />
        <h1 className="mt-md text-headline-lg text-on-surface">{block.name}</h1>
        <div className="mt-lg grid gap-md sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <ProjectCard key={p.id} project={p} mode={mode} />
          ))}
        </div>
      </div>
    </>
  );
}
