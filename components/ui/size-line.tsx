import { AreaRange } from '@/components/ui/area-text';
import { unitTypesText } from '@/lib/project';
import { cn } from '@/lib/utils';
import type { ProjectSummary } from '@/data/types';
import { useT } from '@/i18n/t';

/**
 * A card's summary of its units as label and value rows (Astryx's MetadataList pattern, without
 * loading its stylesheet). Always two single rows, so cards stay the same size whether a project
 * has one unit type or two hundred units.
 */
export function SizeLine({
  project,
  className,
}: {
  project: Pick<ProjectSummary, 'areaMinSqft' | 'areaMaxSqft' | 'unitTypes' | 'areaIsCarpet'>;
  className?: string;
}) {
  const t = useT();
  if (project.areaMinSqft == null) return null;
  return (
    <dl
      className={cn(
        'grid grid-cols-[auto_minmax(0,1fr)] gap-x-md gap-y-xs text-body-md',
        className,
      )}
    >
      <dt className="text-on-surface-variant">
        {t(project.areaIsCarpet ? 'Carpet area' : 'Area')}
      </dt>
      <dd className="truncate text-on-surface tabular-nums">
        <AreaRange min={project.areaMinSqft} max={project.areaMaxSqft} />
      </dd>
      <dt className="text-on-surface-variant">{t('Unit types')}</dt>
      <dd className="truncate text-on-surface">{unitTypesText(project.unitTypes, t)}</dd>
    </dl>
  );
}
