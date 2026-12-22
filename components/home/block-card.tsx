import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { Rate } from '@/components/ui/area-text';
import { ProjectImage } from '@/components/ui/project-image';
import { RegZoneBadge } from '@/components/ui/reg-zone-badge';
import { pluralise } from '@/lib/format';
import { blockPlaceholder } from '@/lib/placeholders';
import { regZoneTag } from '@/lib/rules';
import type { BlockSummary, Mode } from '@/data/types';

/**
 * Block card. In Commercial mode it shows the block's zone hint. A block default is only a
 * hint (the project's own tag wins), so it is always presented as "Likely", never "Confirmed".
 */
export function BlockCard({ block, mode }: { block: BlockSummary; mode: Mode }) {
  const tag =
    block.defaultRegZone === 'unknown'
      ? null
      : regZoneTag(
          { regZone: block.defaultRegZone, sezSubtype: null, confidence: 'likely' },
          'commercial',
          mode,
        );
  return (
    <article className="relative flex w-44 shrink-0 flex-col overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest hover:border-primary lg:w-auto">
      <ProjectImage
        media={{
          // MOCK-DATA: stand-in block picture.
          url: blockPlaceholder(block.landUse),
          altText: `${block.name} (placeholder image)`,
          isArtistImpression: false,
        }}
        alt={`${block.name} placeholder`}
        ratio="3 / 2"
        sizes="(min-width: 1024px) 400px, 176px"
      />
      <div className="flex flex-1 flex-col gap-sm p-md">
        <div>
          <div className="flex items-center justify-between gap-xs">
            <h3 className="text-title-lg text-on-surface">{block.name}</h3>
            <RegZoneBadge tag={tag} />
          </div>
          <p className="text-body-sm text-on-surface-variant tabular-nums">
            {pluralise(block.projectCount, 'project')}
          </p>
        </div>
        {block.avgRatePerSqftInr ? (
          <div className="rounded-md bg-surface-container-low px-md py-sm">
            <p className="text-label-md text-on-surface-variant">Average rate</p>
            <p className="text-title-sm text-on-surface tabular-nums">
              <Rate ratePerSqftInr={block.avgRatePerSqftInr} />
            </p>
          </div>
        ) : null}
        <Link
          href={`/listings?mode=${mode}&block=${block.slug}`}
          className="mt-auto inline-flex min-h-[44px] items-center gap-xs text-label-lg text-primary after:absolute after:inset-0 after:content-['']"
        >
          View projects
          <span className="sr-only"> in {block.name}</span>
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
