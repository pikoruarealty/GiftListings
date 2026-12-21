import type { RegZoneTag } from '@/lib/rules/reg-zone';
import { Badge } from './badge';

/**
 * Renders a tag produced by `regZoneTag()`. That function is the gate: it returns null
 * in Residential mode and on residential projects, so callers pass its result straight
 * in and render nothing when it is null. The confidence level is always shown.
 */
export function RegZoneBadge({ tag }: { tag: RegZoneTag | null }) {
  if (!tag) return null;
  const tone =
    tag.confidence === 'confirmed'
      ? 'primary'
      : tag.confidence === 'likely'
        ? 'caution'
        : 'neutral';
  return (
    <Badge tone={tone} title={tag.subtypeLabel ?? undefined}>
      {tag.text}
    </Badge>
  );
}
