import type { Mode, ProjectSummary } from '@/data/types';
import { regZoneTag, type RegZoneTag } from '@/lib/rules/reg-zone';

/**
 * A block's SEZ/DTA tag, taken from its projects and shown only when they all say the same.
 * The block's own default is a hint, so it is not used here.
 */
export function blockZoneTag(projects: ProjectSummary[], mode: Mode): RegZoneTag | null {
  const tags = projects.flatMap((p) => regZoneTag(p.regZone, p.projectType, mode) ?? []);
  const texts = new Set(tags.map((t) => t.text));
  return tags.length === projects.length && texts.size === 1 ? tags[0]! : null;
}
