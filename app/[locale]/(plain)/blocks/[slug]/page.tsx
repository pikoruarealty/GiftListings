import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getBlockRepository } from '@/data';
import { BlockFacts } from '@/components/blocks/block-facts';
import { BlockMap } from '@/components/blocks/block-map';
import { BackHeader } from '@/components/layout/back-header';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { EmptyState } from '@/components/ui/empty-state';
import { ModeTabs } from '@/components/ui/mode-tabs';
import { ProjectCard } from '@/components/ui/project-card';
import { blockZoneTag } from '@/lib/blocks';
import { parseMode } from '@/lib/rules';
import { pageMetadata } from '@/lib/seo/metadata';
import { getT } from '@/i18n/server';
import { localPlace } from '@/i18n/words';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ mode?: string }> };

// No generateStaticParams: the page reads ?mode, so it renders per request. Listing params made a
// build with no blocks yet treat it as static, and every block page then failed with a 500.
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

export default async function BlockPage({ params, searchParams }: Props) {
  const asked = (await searchParams).mode;
  const { slug } = await params;
  const repo = getBlockRepository();
  const [residential, commercial] = await Promise.all([
    repo.getBySlug(slug, 'residential'),
    repo.getBySlug(slug, 'commercial'),
  ]);
  if (!residential || !commercial) notFound();

  // Without a chosen mode, a block with only commercial projects shows those, not nothing.
  const mode = asked
    ? parseMode(asked)
    : !residential.projectCount && commercial.projectCount
      ? 'commercial'
      : 'residential';
  const block = mode === 'commercial' ? commercial : residential;
  const projects = await repo.listProjects(block.id, mode);
  const others = await repo.listBlocks(mode);

  const t = await getT();
  const name = localPlace(block.name, t);
  return (
    <>
      <BackHeader title={name} backHref={`/blocks?mode=${mode}`} />
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-xl pt-lg pb-16 lg:px-8 lg:pt-6 lg:pb-24">
        <Breadcrumbs
          crumbs={[
            { name: t('Home'), path: '/' },
            { name: t('Blocks'), path: '/blocks' },
            { name },
          ]}
        />
        <div className="flex flex-col gap-lg px-5 lg:px-0">
          <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only">{name}</h1>
          {residential.projectCount && commercial.projectCount ? (
            <ModeTabs mode={mode} hrefFor={(m) => `/blocks/${slug}?mode=${m}`} />
          ) : null}
          <BlockFacts block={block} mode={mode} zone={blockZoneTag(projects, mode)} />
        </div>

        <div className="flex flex-col gap-xl lg:grid lg:grid-cols-[minmax(0,1fr)_440px] lg:items-start lg:gap-12">
          <section aria-labelledby="in-this-block" className="px-5 lg:px-0">
            <h2 id="in-this-block" className="sr-only">
              {t('Projects in {place}', { place: name })}
            </h2>
            {projects.length ? (
              <div className="grid gap-x-6 gap-y-10 sm:grid-cols-[repeat(2,minmax(0,1fr))]">
                {projects.map((p, i) => (
                  <ProjectCard key={p.id} project={p} mode={mode} priority={i === 0} />
                ))}
              </div>
            ) : (
              <EmptyState
                title={t(
                  mode === 'commercial'
                    ? 'No commercial projects here yet'
                    : 'No residential projects here yet',
                )}
              />
            )}
          </section>
          <section aria-labelledby="on-the-map" className="flex flex-col gap-sm">
            <h2 id="on-the-map" className="px-5 text-title-lg text-on-surface lg:px-0">
              {t('On the block map')}
            </h2>
            <BlockMap
              blocks={others.map((b) => ({ block: b, href: `/blocks/${b.slug}?mode=${mode}` }))}
              mode={mode}
              selectedSlug={block.slug}
              className="lg:aspect-square"
            />
          </section>
        </div>
      </div>
    </>
  );
}
