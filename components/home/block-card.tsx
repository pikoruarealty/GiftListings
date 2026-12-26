import { Link } from '@/i18n/navigation';
import { ChevronRight } from 'lucide-react';
import { Rate } from '@/components/ui/area-text';
import { ProjectImage } from '@/components/ui/project-image';
import { RegZoneBadge } from '@/components/ui/reg-zone-badge';
import { blockPlaceholder } from '@/lib/placeholders';
import type { RegZoneTag } from '@/lib/rules/reg-zone';
import type { BlockSummary, Mode } from '@/data/types';
import { CARD_HOVER } from '@/components/ui/card-hover';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/t';

/** Block card. `tag` is the zone its projects agree on, and is null in Residential mode. */
export function BlockCard({
  block,
  mode,
  tag,
}: {
  block: BlockSummary;
  mode: Mode;
  tag: RegZoneTag | null;
}) {
  const t = useT();
  return (
    <article
      className={cn(
        'relative flex w-64 shrink-0 flex-col overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest lg:w-auto',
        CARD_HOVER,
      )}
    >
      <ProjectImage
        media={{
          // MOCK-DATA: stand-in block picture.
          url: blockPlaceholder(block.blockNo),
          altText: `${block.name} (placeholder image)`,
          isArtistImpression: false,
        }}
        alt={`${block.name} placeholder`}
        ratio="3 / 2"
        sizes="(min-width: 1024px) 400px, 256px"
      />
      <div className="flex flex-1 flex-col gap-sm p-lg">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-xs">
            <h3 className="text-title-lg text-on-surface">
              {t('Block {block}, Zone {zone}', { block: block.blockNo, zone: block.zoneNo })}
            </h3>
            <RegZoneBadge tag={tag} />
          </div>
          <p className="text-body-sm text-on-surface-variant tabular-nums">
            {t(block.projectCount === 1 ? '{count} project' : '{count} projects', {
              count: block.projectCount,
            })}
          </p>
        </div>
        {block.avgRatePerSqftInr ? (
          <div className="rounded-md bg-surface-container-low px-md py-sm">
            <p className="text-label-md text-on-surface-variant">{t('Average rate')}</p>
            <p className="text-title-sm text-on-surface tabular-nums">
              <Rate ratePerSqftInr={block.avgRatePerSqftInr} />
            </p>
          </div>
        ) : null}
        <Link
          href={`/listings?mode=${mode}&block=${block.slug}`}
          className="mt-auto inline-flex min-h-[44px] items-center gap-xs text-label-lg text-primary after:absolute after:inset-0 after:content-['']"
        >
          {t('View projects')}
          <span className="sr-only">
            {' '}
            {t('Block {block}, Zone {zone}', { block: block.blockNo, zone: block.zoneNo })}
          </span>
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
