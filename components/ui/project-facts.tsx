import { formatDistanceKm, formatMonthYear } from '@/lib/format';
import { unitTypesText } from '@/lib/project';
import { regZoneTag, STAGE_LABEL } from '@/lib/rules';
import type { Mode, ProjectSummary } from '@/data/types';
import { AreaRange } from './area-text';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';

/** The short facts of a listing, each worded once for the card, the row, the map and the index. */

/** "Block 41, Zone 4, GIFT SEZ": the zone type only where `regZoneTag` allows it. */
export function PlaceText({
  project,
  mode,
}: {
  project: Pick<ProjectSummary, 'block' | 'regZone' | 'projectType'>;
  mode: Mode;
}) {
  const t = useT();
  const tag = regZoneTag(project.regZone, project.projectType, mode);
  return (
    <>
      {t('Block {block}, Zone {zone}', {
        block: project.block.blockNo,
        zone: project.block.zoneNo,
      })}
      {tag ? `, ${t(tag.text).replace(/ · (.+)$/, ' ($1)')}` : ''}
    </>
  );
}

/** "900 m from GIFT City Club". Empty until the project is on the map. */
export function DistanceText({
  project,
}: {
  project: Pick<ProjectSummary, 'landmark' | 'metroKm'>;
}) {
  const t = useT();
  const near =
    project.landmark ??
    (project.metroKm != null ? { name: 'GIFT City Metro', distanceKm: project.metroKm } : null);
  if (!near) return null;
  return (
    <>
      {t('{distance} from {place}', {
        distance: localWords(formatDistanceKm(near.distanceKm), t),
        place: t(near.name),
      })}
    </>
  );
}

/** "Ready to move", "Possession Dec 2028", or the stage when no date is known. */
export function WhenText({
  project,
}: {
  project: Pick<ProjectSummary, 'stage' | 'possessionDate'>;
}) {
  const t = useT();
  const date = localWords(formatMonthYear(project.possessionDate), t);
  return (
    <>
      {project.stage !== 'ready_to_move' && date
        ? t('Possession {date}', { date })
        : t(STAGE_LABEL[project.stage])}
    </>
  );
}

/**
 * "2, 3 BHK" or "Shops, Offices". Homes whose bedrooms are not listed are left out beside homes
 * whose bedrooms are: "2, 3 BHK, Apartments" says nothing more.
 */
export function TypesText({ project }: { project: Pick<ProjectSummary, 'unitTypes'> }) {
  const t = useT();
  const counted = project.unitTypes.some((u) => u.unitKind === 'apartment' && u.bedrooms != null);
  const types = counted
    ? project.unitTypes.filter((u) => u.unitKind !== 'apartment' || u.bedrooms != null)
    : project.unitTypes;
  return <>{unitTypesText(types, t)}</>;
}

/** "2, 3 BHK" then "900 – 1,400 sq ft carpet", side by side on one line. */
export function SizeText({
  project,
}: {
  project: Pick<ProjectSummary, 'areaMinSqft' | 'areaMaxSqft' | 'areaIsCarpet' | 'unitTypes'>;
}) {
  const t = useT();
  const types = <TypesText project={project} />;
  if (project.areaMinSqft == null) return <span className="block truncate">{types}</span>;
  return (
    <span className="flex flex-wrap gap-x-md">
      <span>{types}</span>
      <span className="tabular-nums">
        <AreaRange min={project.areaMinSqft} max={project.areaMaxSqft} />
        {project.areaIsCarpet ? ` ${t('carpet')}` : ''}
      </span>
    </span>
  );
}
