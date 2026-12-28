import { List } from 'lucide-react';
import { Rate } from '@/components/ui/area-text';
import { LinkButton } from '@/components/ui/button';
import { RegZoneBadge } from '@/components/ui/reg-zone-badge';
import type { RegZoneTag } from '@/lib/rules/reg-zone';
import type { BlockSummary, Mode } from '@/data/types';
import { useT } from '@/i18n/t';

/** Count, zone and average rate of a block, with the way into the full listings. */
export function BlockFacts({
  block,
  mode,
  zone,
  children,
}: {
  block: BlockSummary;
  mode: Mode;
  zone: RegZoneTag | null;
  /** The block's name, where it belongs with these. */
  children?: React.ReactNode;
}) {
  const t = useT();
  return (
    <div className="flex flex-wrap items-center justify-between gap-md">
      <div>
        {children}
        <p className="flex flex-wrap items-center gap-sm text-body-md text-on-surface">
          {t(
            mode === 'commercial'
              ? block.projectCount === 1
                ? '{count} commercial project'
                : '{count} commercial projects'
              : block.projectCount === 1
                ? '{count} residential project'
                : '{count} residential projects',
            { count: block.projectCount },
          )}
          <RegZoneBadge tag={zone} />
        </p>
        {block.avgRatePerSqftInr ? (
          <p className="text-body-md text-on-surface-variant tabular-nums">
            {t('Average rate')} <Rate ratePerSqftInr={block.avgRatePerSqftInr} />
          </p>
        ) : null}
      </div>
      {block.projectCount ? (
        <LinkButton
          href={`/listings?mode=${mode}&block=${block.slug}`}
          variant="secondary"
          className="px-md"
        >
          <List className="size-4" aria-hidden="true" />
          {t('Open in listings')}
        </LinkButton>
      ) : null}
    </div>
  );
}
