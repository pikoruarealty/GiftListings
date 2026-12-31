/** What the assistant is told about the published listings. Server only. */
import { factRows } from '@/lib/config/project-facts';
import { formatAcres, formatArea, formatInrRange, formatMonthYear } from '@/lib/format';
import { FEATURES, featuresOf } from '@/lib/match/features';
import { STAGE_LABEL, UNIT_KIND_LABEL } from '@/lib/rules';
import { regZoneTag } from '@/lib/rules/reg-zone';
import { projectPageMode } from '@/lib/rules/mode';
import type { Knowledge } from '@/lib/ai/assistant';
import type { Vocabulary } from '@/lib/match/parse';
import type { ProjectRepository } from './repositories/project-repository';
import type { DeveloperRepository } from './repositories/developer-repository';
import type { Mode, ProjectDetail } from './types';

const MODES: Mode[] = ['residential', 'commercial'];

/** The building facts of the page's overview table, worked out the same way. */
function buildingFacts(p: ProjectDetail): string[] {
  const floors = p.towers.flatMap((t) => (t.floors == null ? [] : [t.floors]));
  const towers = p.towers.length || p.facts.towers;
  const tallest = floors.length ? Math.max(...floors) : p.facts.floors;
  return [
    towers ? `towers: ${towers}` : null,
    tallest ? `floors: ${tallest}` : null,
    p.totalUnits ? `total units: ${p.totalUnits}` : null,
    p.landAreaAcres ? `project area ${formatAcres(p.landAreaAcres)}` : null,
    ...factRows(p.facts, p.projectType)
      .filter((f) => f.key !== 'towers' && f.key !== 'floors')
      .map((f) => `${f.label.toLowerCase()}: ${f.value}`),
  ].filter((v): v is string => !!v);
}

/** One published project on one line: only what its own page shows openly. */
export function listingLine(p: ProjectDetail): string {
  const units = p.configurations.map((u) => {
    const size = formatArea(u.carpetAreaSqft, 'sqft');
    const name = u.bedrooms != null ? `${u.bedrooms} BHK` : UNIT_KIND_LABEL[u.unitKind];
    // Each type's own figures: the project's range would not say what a 3 BHK costs.
    const price =
      u.priceOnRequest || u.priceMinInr == null
        ? ''
        : ` for ${formatInrRange(u.priceMinInr, u.priceMaxInr)}`;
    const rent =
      u.rentMinInr == null ? '' : ` rent ${formatInrRange(u.rentMinInr, u.rentMaxInr)}/month`;
    const rera = u.reraArea
      ? ` (RERA area ${formatArea(u.reraArea.totalMinSqft, 'sqft')}: carpet plus balcony and terrace)`
      : '';
    return `${name} ${size}${u.areaIsCarpet ? ' carpet' : ''}${rera}${price}${rent}`;
  });
  const offers = p.offerModes.join('/');
  const zone = regZoneTag(p.regZone, p.projectType, projectPageMode(p.projectType))?.text;
  const features = [...featuresOf(p.amenities.map((a) => a.label))].map((f) => FEATURES[f]);
  return [
    p.slug,
    p.name,
    p.projectType,
    STAGE_LABEL[p.stage],
    `Block ${p.block.blockNo}, Zone ${p.block.zoneNo}`,
    zone,
    `by ${p.developer.name}`,
    ...buildingFacts(p),
    units.length ? `units: ${[...new Set(units)].slice(0, 12).join(', ')}` : null,
    offers ? `offered: ${offers}` : null,
    p.priceMinInr == null
      ? 'price on request'
      : `price ${formatInrRange(p.priceMinInr, p.priceMaxInr)}`,
    p.metroKm != null ? `metro ${p.metroKm} km` : null,
    p.possessionDate ? `possession ${formatMonthYear(p.possessionDate)}` : null,
    p.reraRegistrationNo ? 'RERA registered' : null,
    p.certified ? 'GCD Certified' : null,
    features.length ? `has: ${features.join(', ')}` : null,
  ]
    .filter(Boolean)
    .join(' | ');
}

export async function readKnowledge(
  projects: ProjectRepository,
  developers: DeveloperRepository,
): Promise<Knowledge> {
  const sides = await Promise.all(
    MODES.map(async (mode) => ({
      items: (await projects.list({ mode, pageSize: 500 })).items,
      options: await projects.listFilterOptions(mode),
    })),
  );
  const slugs = [...new Set(sides.flatMap((s) => s.items.map((p) => p.slug)))];
  const details = (await Promise.all(slugs.map((slug) => projects.getBySlug(slug)))).filter(
    (p): p is ProjectDetail => !!p,
  );
  const vocabulary: Vocabulary = {
    blocks: sides
      .flatMap((s) => s.options.blocks)
      .map((b) => ({ slug: b.slug, blockNo: Number(/Block (\d+)/.exec(b.name)?.[1]) })),
    developers: (await developers.list()).map((d) => ({ slug: d.slug, name: d.name })),
    projects: details.map((p) => p.name),
  };
  return { listings: details.map(listingLine), slugs: details.map((p) => p.slug), vocabulary };
}
