import Link from 'next/link';
import { pluralise } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { BlockSummary } from '@/data/types';

export interface MapBlock {
  block: BlockSummary;
  /** "SEZ", "DTA · Likely". Commercial mode only. */
  zone: string | null;
}

/**
 * The schematic block map. Each block sits where its geometry says, on a 0-100 grid. A block
 * with no projects in the mode is drawn for context but is not a link. Used both by the
 * server-rendered block page and inside the Blocks screen's client component.
 */
export function BlockMap({
  blocks,
  selectedSlug,
  hrefFor,
  onPick,
}: {
  blocks: MapBlock[];
  selectedSlug?: string;
  hrefFor: (block: BlockSummary) => string;
  /** Pick a block without leaving the page. A new-tab click still follows the link. */
  onPick?: (block: BlockSummary) => void;
}) {
  return (
    <figure className="flex flex-col gap-xs">
      <ul className="relative aspect-[4/5] w-full rounded-lg bg-primary-tint sm:aspect-[4/3]">
        {blocks.map(({ block, zone }) => {
          const geo = block.mapGeometry;
          if (!geo) return null;
          const selected = block.slug === selectedSlug;
          const empty = block.projectCount === 0;
          const cell =
            'flex size-full flex-col items-center justify-center rounded-md border p-[2px] text-center';
          const content = (
            <>
              <span className="text-title-sm text-on-surface">Block {block.blockNo}</span>
              <span className="text-label-md text-on-surface-variant">
                {empty ? 'No projects' : pluralise(block.projectCount, 'project')}
              </span>
              {zone ? <span className="text-label-sm text-primary">{zone}</span> : null}
            </>
          );
          return (
            <li
              key={block.id}
              className="absolute"
              style={{
                left: `${geo.x}%`,
                top: `${geo.y}%`,
                width: `${geo.w}%`,
                height: `${geo.h}%`,
              }}
            >
              {empty ? (
                <div className={cn(cell, 'border-dashed border-outline-variant')}>{content}</div>
              ) : (
                <Link
                  href={hrefFor(block)}
                  // No handler at all on the server-rendered page: it cannot pass functions on.
                  {...(onPick
                    ? {
                        onClick: (e: React.MouseEvent) => {
                          if (e.ctrlKey || e.metaKey || e.shiftKey) return;
                          e.preventDefault();
                          onPick(block);
                        },
                      }
                    : {})}
                  aria-current={selected ? 'true' : undefined}
                  aria-label={`${block.name}, ${pluralise(block.projectCount, 'project')}${zone ? `, ${zone}` : ''}`}
                  className={cn(
                    cell,
                    selected
                      ? 'border-2 border-primary bg-primary-container'
                      : 'border-outline-variant bg-surface-container-lowest hover:border-primary',
                  )}
                >
                  {content}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
      <figcaption className="px-lg text-label-md text-on-surface-variant lg:px-0">
        Schematic map, not to scale.
      </figcaption>
    </figure>
  );
}
