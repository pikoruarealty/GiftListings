import type { Metadata } from 'next';
import { getBlockRepository } from '@/data';
import { BlockExplorer } from '@/components/blocks/block-explorer';
import { TabHeader } from '@/components/layout/tab-header';
import { ModeTabs } from '@/components/ui/mode-tabs';
import { blockZoneTag } from '@/lib/blocks';
import { parseMode } from '@/lib/rules';
import { pageMetadata } from '@/lib/seo/metadata';
import { getT } from '@/i18n/server';

export const generateMetadata = (): Promise<Metadata> =>
  pageMetadata({
    title: 'Blocks and zones in GIFT City',
    description:
      'Explore GIFT City by block and zone: how many residential and commercial projects each block has.',
    path: '/blocks',
  });

type Props = { searchParams: Promise<{ mode?: string; block?: string }> };

export default async function BlocksPage({ searchParams }: Props) {
  const asked = await searchParams;
  const mode = parseMode(asked.mode);
  const repo = getBlockRepository();
  const blocks = await Promise.all(
    (await repo.listBlocks(mode)).map(async (block) => {
      const projects = block.projectCount ? await repo.listProjects(block.id, mode) : [];
      return { block, projects, tag: blockZoneTag(projects, mode) };
    }),
  );
  const t = await getT();
  return (
    <>
      <TabHeader title={t('City map')} />
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-xl pt-lg pb-16 lg:px-8 lg:pt-10 lg:pb-24">
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only">
          {t('GIFT City by block and zone')}
        </h1>
        <div className="px-5 lg:px-0">
          <ModeTabs mode={mode} hrefFor={(m) => `/blocks?mode=${m}`} />
        </div>
        <BlockExplorer key={mode} blocks={blocks} mode={mode} initialSlug={asked.block} />
      </div>
    </>
  );
}
