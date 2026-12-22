'use client';

import { useState } from 'react';
import { EmptyState } from '@/components/ui/empty-state';
import { ProjectRow } from '@/components/ui/project-row';
import type { RegZoneTag } from '@/lib/rules/reg-zone';
import type { BlockSummary, Mode, ProjectSummary } from '@/data/types';
import { BlockFacts } from './block-facts';
import { BlockMap } from './block-map';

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
  const [slug, setSlug] = useState(initialSlug);
  const open = blocks.filter((b) => b.block.projectCount > 0);
  const picked = open.find((b) => b.block.slug === slug) ?? open[0];
  const address = (block: BlockSummary) => `/blocks?mode=${mode}&block=${block.slug}`;

  return (
    <div className="flex flex-col gap-xl lg:grid lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start">
      <BlockMap
        blocks={blocks.map((b) => ({
          block: b.block,
          // "Zone status · Unverified" does not fit a cell; the panel says it in full.
          zone: b.tag && b.tag.label !== 'Zone status' ? b.tag.text : null,
        }))}
        selectedSlug={picked?.block.slug}
        hrefFor={address}
        onPick={(block) => {
          setSlug(block.slug);
          window.history.replaceState(null, '', address(block));
        }}
      />
      {picked ? (
        <section
          aria-labelledby="picked-block"
          aria-live="polite"
          className="flex flex-col gap-md px-lg lg:px-0"
        >
          <div>
            <h2 id="picked-block" className="text-headline-md text-on-surface">
              {picked.block.name}
            </h2>
            <BlockFacts block={picked.block} mode={mode} zone={picked.tag} />
          </div>
          <ul className="flex flex-col gap-sm">
            {picked.projects.map((p) => (
              <li key={p.id}>
                <ProjectRow project={p} mode={mode} />
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <EmptyState title={`No ${mode} projects yet`} className="mx-lg lg:mx-0" />
      )}
    </div>
  );
}
