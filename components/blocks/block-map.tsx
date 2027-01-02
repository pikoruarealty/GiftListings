'use client';

import { useMemo } from 'react';
import { useRouter } from '@/i18n/navigation';
import { ChipLink, ChipRow } from '@/components/ui/chip';
import { SiteMap } from '@/components/ui/map/site-map';
import type { MapPin, MapShape } from '@/components/ui/map/types';
import { CITY_OUTLINE } from '@/lib/geo/city';
import { SEZ_OUTLINE } from '@/lib/geo/sez';
import { cn } from '@/lib/utils';
import type { BlockSummary, Mode } from '@/data/types';
import { useT } from '@/i18n/t';
import { localPlace } from '@/i18n/words';

export interface MapBlock {
  block: BlockSummary;
  /** Where picking the block leads. */
  href: string;
}

/** The lines never change, so they are made once. */
const SHAPES: MapShape[] = [
  { id: 'city', ring: CITY_OUTLINE, boundary: true },
  { id: 'sez', ring: SEZ_OUTLINE },
];

/**
 * GIFT City on a real map: its boundary, the SEZ shaded and a pin per block. The same blocks are listed under
 * it as links, which work without the map.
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
  const t = useT();
  const router = useRouter();
  const open = useMemo(() => blocks.filter((b) => b.block.projectCount > 0), [blocks]);

  const { pins, fit } = useMemo(() => {
    const pins: MapPin[] = open.flatMap(({ block }) =>
      block.centre
        ? [
            {
              ...block.centre,
              id: block.slug,
              text: String(block.blockNo),
              title: `${localPlace(block.name, t)}, ${t(block.projectCount === 1 ? '{count} project' : '{count} projects', { count: block.projectCount })}`,
              kind: 'block' as const,
            },
          ]
        : [],
    );
    return { pins, fit: [...SEZ_OUTLINE, ...pins] };
  }, [open, t]);

  const choose = (slug: string) => {
    const found = open.find((b) => b.block.slug === slug);
    if (!found) return;
    if (onPick) onPick(found.block);
    else router.push(found.href);
  };

  return (
    <figure className="flex flex-col gap-md px-5 lg:px-0">
      <SiteMap
        label={t('Map of GIFT City blocks')}
        pins={pins}
        shapes={SHAPES}
        fit={fit}
        selectedId={selectedSlug}
        onPick={choose}
        className={cn('aspect-square overflow-hidden rounded-lg sm:aspect-[4/3]', className)}
      />
      <figcaption className="flex items-start gap-sm text-label-md text-on-surface-variant">
        <span
          aria-hidden="true"
          className="mt-[2px] size-3 shrink-0 rounded-sm border border-primary bg-primary-container"
        />
        <span>
          {t(mode === 'commercial' ? 'SEZ. The rest of GIFT City is DTA.' : 'GIFT SEZ.')}{' '}
          {t(
            'The dashed line is GIFT City’s boundary. Lines are traced from the city’s master plan and are approximate. Numbers are blocks.',
          )}
        </span>
      </figcaption>
      <ChipRow className="-mx-5 px-5">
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
            {localPlace(block.name, t).replace(/,.*$/, '')}
            <span className="font-normal opacity-75">{block.projectCount}</span>
            <span className="sr-only"> {t(block.projectCount === 1 ? 'project' : 'projects')}</span>
          </ChipLink>
        ))}
      </ChipRow>
    </figure>
  );
}
