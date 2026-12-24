import { MapPin } from 'lucide-react';
import { RegZoneBadge } from '@/components/ui/reg-zone-badge';
import { formatDistanceKm } from '@/lib/format';
import type { RegZoneTag } from '@/lib/rules/reg-zone';
import type { ProjectSummary } from '@/data/types';

/**
 * A card's location: block, zone and zone tag, then how far the nearest well-known place is
 * (block numbers alone mean little to most visitors). Always two rows of the same height, so cards stay one size.
 */
export function LocationLine({
  project,
  tag,
}: {
  project: Pick<ProjectSummary, 'block' | 'metroKm' | 'landmark'>;
  tag: RegZoneTag | null;
}) {
  return (
    <div className="text-body-sm text-on-surface-variant">
      <div className="flex min-h-[24px] items-center justify-between gap-sm">
        <p className="inline-flex min-w-0 items-center gap-xs">
          <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{project.block.name}</span>
        </p>
        <RegZoneBadge tag={tag} />
      </div>
      {/* Indented to sit under the block name, past the pin. */}
      <p className="min-h-[1lh] truncate pl-[18px]">
        {project.landmark
          ? `${formatDistanceKm(project.landmark.distanceKm)} from ${project.landmark.name}`
          : project.metroKm != null
            ? `${formatDistanceKm(project.metroKm)} from GIFT City Metro`
            : ''}
      </p>
    </div>
  );
}
