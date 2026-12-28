'use client';

import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/ui/empty-state';
import { ProjectRow } from '@/components/ui/project-row';
import type { RegZoneTag } from '@/lib/rules/reg-zone';
import type { BlockSummary, Mode, ProjectSummary } from '@/data/types';
import { BlockFacts } from './block-facts';
import { BlockMap } from './block-map';
import { useT } from '@/i18n/t';
import { localPlace } from '@/i18n/words';

export interface ExploredBlock {
  block: BlockSummary;
  projects: ProjectSummary[];
  tag: RegZoneTag | null;
}

/**
 * The map and the picked block's projects. Picking happens on the page (no reload, so the
 * visitor keeps their place) and the address follows, so it can still be shared.
 */
export function BlockExplorer({
  blocks,
  mode,
  initialSlug,
}: {
  blocks: ExploredBlock[];
  mode: Mode;
  initialSlug?: string;
}) {
  const t = useT();
  const [slug, setSlug] = useState(initialSlug);
  const open = blocks.filter((b) => b.block.projectCount > 0);
  const picked = open.find((b) => b.block.slug === slug) ?? open[0];
  const address = (block: BlockSummary) => `/blocks?mode=${mode}&block=${block.slug}`;
  // Kept the same between picks, so the map is not redrawn.
  const mapped = useMemo(
    () => blocks.map(({ block }) => ({ block, href: `/blocks?mode=${mode}&block=${block.slug}` })),
    [blocks, mode],
  );

  return (
    <div className="flex flex-col gap-xl lg:grid lg:grid-cols-[minmax(0,1fr)_440px] lg:items-start lg:gap-12">
      <BlockMap
        blocks={mapped}
        mode={mode}
        selectedSlug={picked?.block.slug}
        onPick={(block) => {
          setSlug(block.slug);
          window.history.replaceState(null, '', address(block));
        }}
      />
      {picked ? (
        <section
          aria-labelledby="picked-block"
          aria-live="polite"
          className="flex flex-col gap-md px-5 lg:px-0"
        >
          <div>
            <BlockFacts block={picked.block} mode={mode} zone={picked.tag}>
              <h2 id="picked-block" className="text-headline-md text-on-surface">
                {localPlace(picked.block.name, t)}
              </h2>
            </BlockFacts>
          </div>
          <ul className="border-t border-outline-variant">
            {picked.projects.map((p) => (
              <li key={p.id}>
                <ProjectRow project={p} mode={mode} />
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <EmptyState
          title={t(
            mode === 'commercial' ? 'No commercial projects yet' : 'No residential projects yet',
          )}
          className="mx-lg lg:mx-0"
        />
      )}
    </div>
  );
}
