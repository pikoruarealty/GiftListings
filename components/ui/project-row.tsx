import { PRICE_ON_REQUEST } from '@/lib/format';
import { monthlyLine } from '@/lib/project';
import { projectPageMode } from '@/lib/rules/mode';
import type { Mode, ProjectSummary } from '@/data/types';
import { unitTypesText } from '@/lib/project';
import { ProjectImage } from './project-image';
import { ProjectLink } from './project-link';
import { Monthly, MoneyRange } from './money';
import { CARD_HOVER } from '@/components/ui/card-hover';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/t';

/** Compact row: thumbnail, name, developer and configs, price and block. Used in short lists. */
export function ProjectRow({ project, mode }: { project: ProjectSummary; mode?: Mode }) {
  const t = useT();
  // Lease-only projects have no sale price: show what they do have.
  const side = mode ?? projectPageMode(project.projectType);
  const price =
    project.priceMinInr != null ? (
      <MoneyRange min={project.priceMinInr} max={project.priceMaxInr} />
    ) : monthlyLine(project, side) ? (
      <Monthly project={project} mode={side} />
    ) : (
      t(PRICE_ON_REQUEST)
    );
  return (
    <ProjectLink
      slug={project.slug}
      mode={mode}
      className={cn(
        'flex items-center gap-lg rounded-lg border border-outline-variant bg-surface-container-lowest p-md',
        CARD_HOVER,
      )}
    >
      <ProjectImage
        media={project.heroImage}
        alt={project.name}
        ratio="1 / 1"
        sizes="80px"
        className="size-24 shrink-0 rounded-md"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-xs">
        <h3 className="truncate text-title-lg text-on-surface">{project.name}</h3>
        <p className="truncate text-body-sm text-on-surface-variant">
          {t('by {name}', { name: project.developer.name })} · {unitTypesText(project.unitTypes, t)}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-x-sm">
          <span className="text-title-md text-on-surface tabular-nums">{price}</span>
          <span className="text-label-sm text-on-surface-variant">
            {t('Block {block}, Zone {zone}', {
              block: project.block.blockNo,
              zone: project.block.zoneNo,
            })}
          </span>
        </div>
      </div>
    </ProjectLink>
  );
}
