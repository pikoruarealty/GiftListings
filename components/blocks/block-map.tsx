'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { ChipLink, ChipRow } from '@/components/ui/chip';
import { SiteMap } from '@/components/ui/map/site-map';
import type { MapPin, MapShape } from '@/components/ui/map/types';
import { pluralise } from '@/lib/format';
import { SEZ_OUTLINE } from '@/lib/geo/sez';
import { cn } from '@/lib/utils';
import type { BlockSummary, Mode } from '@/data/types';

export interface MapBlock {
  block: BlockSummary;
  /** Where picking the block leads. */
  href: string;
}

/**
 * GIFT City on a real map: the SEZ shaded, this side's plots and a pin per block. The same
 * blocks are listed under it as links, which work without the map.
 */
export function BlockMap({
  blocks,
  mode,
  selectedSlug,
  onPick,
  className,
}: {
  blocks: MapBlock[];
  mode: Mode;
  selectedSlug?: string;
  /** Pick a block without leaving the page. A new-tab click still follows the link. */
  onPick?: (block: BlockSummary) => void;
  /** Shape of the map's box. */
  className?: string;
}) {
  const router = useRouter();
  const open = useMemo(() => blocks.filter((b) => b.block.projectCount > 0), [blocks]);

  const { pins, shapes, fit } = useMemo(() => {
    const pins: MapPin[] = open.flatMap(({ block }) =>
      block.centre
        ? [
            {
              ...block.centre,
              id: block.slug,
              text: String(block.blockNo),
              title: `${block.name}, ${pluralise(block.projectCount, 'project')}`,
              kind: 'block' as const,
            },
          ]
        : [],
    );
    const shapes: MapShape[] = [
      { id: 'sez', ring: SEZ_OUTLINE, tone: 'area' },
      ...open.flatMap(({ block }) =>
        block.plots.map((ring, i) => ({
          id: `${block.slug}-${i}`,
          ring,
          tone: 'plot' as const,
          group: block.slug,
        })),
      ),
    ];
    return { pins, shapes, fit: [...SEZ_OUTLINE, ...pins] };
  }, [open]);

  const choose = (slug: string) => {
    const found = open.find((b) => b.block.slug === slug);
    if (!found) return;
    if (onPick) onPick(found.block);
    else router.push(found.href);
  };

  return (
    <figure className="flex flex-col gap-sm px-lg lg:px-0">
      <SiteMap
        label="Map of GIFT City blocks"
        pins={pins}
        shapes={shapes}
        fit={fit}
        selectedId={selectedSlug}
        onPick={choose}
        className={cn('aspect-[4/5] sm:aspect-[4/3]', className)}
      />
      <figcaption className="flex items-start gap-sm text-label-md text-on-surface-variant">
        <span
          aria-hidden="true"
          className="mt-[2px] size-3 shrink-0 rounded-sm border border-primary bg-primary-container"
        />
        <span>
          {mode === 'commercial' ? 'SEZ. The rest of GIFT City is DTA.' : 'GIFT SEZ.'} The line is
          traced from the city’s master plan and is approximate. Numbers are blocks.
        </span>
      </figcaption>
      <ChipRow>
        {open.map(({ block, href }) => (
          <ChipLink
            key={block.id}
            href={href}
            selected={block.slug === selectedSlug}
            // No handler at all on the server-rendered page: the link just navigates.
            {...(onPick
              ? {
                  onClick: (e: React.MouseEvent) => {
                    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
                    e.preventDefault();
                    onPick(block);
                  },
                }
              : {})}
          >
            {block.name.replace(/,.*$/, '')} · {block.projectCount}
            <span className="sr-only"> {block.projectCount === 1 ? 'project' : 'projects'}</span>
          </ChipLink>
        ))}
      </ChipRow>
    </figure>
  );
}
