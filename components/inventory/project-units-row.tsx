import { Layers } from 'lucide-react';
import { AreaRange } from '@/components/ui/area-text';
import { buttonVariants } from '@/components/ui/button';
import { ProjectLink } from '@/components/ui/project-link';
import { RegZoneBadge } from '@/components/ui/reg-zone-badge';
import type { InventoryQuery, InventoryRow } from '@/data/types';
import { useT } from '@/i18n/t';
import { localPlace, localWords } from '@/i18n/words';
import { formatDate, formatInteger } from '@/lib/format';
import { inventoryQueryString } from '@/lib/inventory-params';
import { regZoneTag, STAGE_LABEL } from '@/lib/rules';
import { BookedBar } from './booked-bar';

const COUNT_LINE = {
  not_booked: '{count} not booked',
  booked: '{count} booked',
  all: '{count} units',
} as const;

/** One project in the unit search: what matches, how much is booked, and the way in. */
export function ProjectUnitsRow({ row, query }: { row: InventoryRow; query: InventoryQuery }) {
  const t = useT();
  const { project } = row;
  // The unit page takes the same unit filters, not the ones that chose the project.
  // `mode` is added by the link itself.
  const filters = inventoryQueryString({
    mode: 'residential',
    status: query.status,
    minSqft: query.minSqft,
    maxSqft: query.maxSqft,
    minFloor: query.minFloor,
    maxFloor: query.maxFloor,
  });
  const path = filters ? `/units?${filters}` : '/units';

  return (
    <li className="grid gap-md border-b border-outline-variant py-xl md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] md:items-center md:gap-xl">
      <div className="min-w-0">
        <h3 className="text-title-lg text-on-surface">
          <ProjectLink
            slug={project.slug}
            mode={query.mode}
            className="inline-flex min-h-[44px] items-center hover:text-primary hover:underline"
          >
            {project.name}
          </ProjectLink>
        </h3>
        <p className="text-body-sm text-on-surface-variant">
          {project.developer.name} · {localPlace(project.block.name, t)} ·{' '}
          {t(STAGE_LABEL[project.stage])}
        </p>
        <p className="mt-xs flex flex-wrap items-center gap-sm text-body-sm text-on-surface-variant">
          <RegZoneBadge tag={regZoneTag(project.regZone, project.projectType, query.mode)} />
          {t('Filed {date}', { date: localWords(formatDate(row.filedOn), t) ?? '' })}
        </p>
      </div>

      <div className="flex min-w-0 flex-col gap-sm">
        <p className="text-title-md text-on-surface tabular-nums">
          {t(COUNT_LINE[query.status], { count: formatInteger(row.matching) })}
          <span className="block text-body-sm font-normal text-on-surface-variant">
            <AreaRange min={row.matchingMinSqft} max={row.matchingMaxSqft} />
          </span>
        </p>
        <BookedBar booked={row.booked} total={row.total} />
      </div>

      <ProjectLink
        slug={project.slug}
        mode={query.mode}
        path={path}
        className={buttonVariants({ variant: 'secondary' })}
      >
        <Layers className="size-4" aria-hidden="true" />
        {t('See floors')}
        <span className="sr-only"> {project.name}</span>
      </ProjectLink>
    </li>
  );
}
