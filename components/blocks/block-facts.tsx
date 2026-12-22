import { List } from 'lucide-react';
import { Rate } from '@/components/ui/area-text';
import { LinkButton } from '@/components/ui/button';
import { RegZoneBadge } from '@/components/ui/reg-zone-badge';
import { pluralise } from '@/lib/format';
import type { RegZoneTag } from '@/lib/rules/reg-zone';
import type { BlockSummary, Mode } from '@/data/types';

/** Count, zone and average rate of a block, with the way into the full listings. */
export function BlockFacts({
  block,
  mode,
  zone,
}: {
  block: BlockSummary;
  mode: Mode;
  zone: RegZoneTag | null;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-sm lg:justify-start lg:gap-xl">
      <div>
        <p className="flex flex-wrap items-center gap-sm text-body-md text-on-surface">
          {pluralise(block.projectCount, `${mode} project`)}
          <RegZoneBadge tag={zone} />
        </p>
        {block.avgRatePerSqftInr ? (
          <p className="text-body-md text-on-surface-variant tabular-nums">
            Average rate <Rate ratePerSqftInr={block.avgRatePerSqftInr} />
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
          Open in listings
        </LinkButton>
      ) : null}
    </div>
  );
}
