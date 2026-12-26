import { formatMonthYear } from '@/lib/format';
import { Stamp } from './stamp';
import { monthlyLine } from '@/lib/project';
import { regZoneTag, STAGE_LABEL } from '@/lib/rules';
import { cn } from '@/lib/utils';
import type { Mode, ProjectSummary } from '@/data/types';
import { Badge } from './badge';
import { LocationLine } from './location-line';
import { Monthly, MoneyRange } from './money';
import { ProjectImage } from './project-image';
import { ProjectLink } from './project-link';
import { SaveButton } from './save-button';
import { SizeLine } from './size-line';
import { CARD_HOVER } from '@/components/ui/card-hover';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';

/**
 * The one project card. `vertical` for carousels and grids, `row` for dense lists
 * (image left). Whole card is one link (stretched title link); the save button sits
 * above it. The sale price leads; monthly rent and lease follow.
 */
export function ProjectCard({
  project,
  mode,
  variant = 'vertical',
  priority = false,
  className,
}: {
  project: ProjectSummary;
  mode: Mode;
  variant?: 'vertical' | 'row';
  priority?: boolean;
  className?: string;
}) {
  const t = useT();
  const tag = regZoneTag(project.regZone, project.projectType, mode);
  const row = variant === 'row';
  const possession = localWords(formatMonthYear(project.possessionDate), t);
  const monthly = monthlyLine(project, mode, undefined, t);
  // The date of whatever price the card shows.
  const asOf =
    monthly || project.priceMinInr != null
      ? localWords(formatMonthYear(project.priceAsOf), t)
      : null;

  return (
    <article
      className={cn(
        'relative flex overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest',
        CARD_HOVER,
        row ? 'flex-row' : 'flex-col',
        className,
      )}
    >
      <div className={cn('relative shrink-0', row ? 'w-[132px] sm:w-[200px]' : 'w-full')}>
        <ProjectImage
          media={project.heroImage}
          alt={`${project.name}, ${project.block.name}`}
          ratio={row ? '1 / 1' : '3 / 2'}
          sizes={row ? '200px' : '(min-width: 1024px) 360px, 90vw'}
          priority={priority}
          className="h-full w-full"
        />
        <Badge tone="overlay" className="absolute top-sm left-sm">
          {t(STAGE_LABEL[project.stage])}
        </Badge>
        {project.certified ? (
          <Stamp
            kind="certified"
            className={cn(
              'absolute left-xs',
              row ? 'bottom-xs size-[48px]' : 'bottom-[34px] size-[64px]',
            )}
          />
        ) : null}
        <SaveButton
          projectId={project.id}
          projectName={project.name}
          className="absolute top-xs right-xs z-10"
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-sm p-lg">
        <h3 className="text-title-lg text-on-surface">
          <ProjectLink
            slug={project.slug}
            mode={mode}
            className="line-clamp-2 after:absolute after:inset-0 after:content-[''] focus-visible:outline-offset-[-2px]"
          >
            {project.name}
          </ProjectLink>
        </h3>
        <p className="truncate text-body-sm text-on-surface-variant">{project.developer.name}</p>
        <LocationLine project={project} tag={tag} />
        <SizeLine project={project} />
        <div className="mt-auto flex flex-wrap items-baseline justify-between gap-x-md pt-xs">
          <p className="text-title-lg text-primary">
            <MoneyRange min={project.priceMinInr} max={project.priceMaxInr} />
          </p>
          {possession ? (
            <p className="text-label-md text-on-surface-variant">
              {t('Possession {date}', { date: possession })}
            </p>
          ) : null}
        </div>
        {monthly || asOf ? (
          <p className="text-label-md text-on-surface-variant tabular-nums">
            {monthly ? <Monthly project={project} mode={mode} /> : null}
            {monthly && asOf ? ' · ' : null}
            {asOf ? t('as of {date}', { date: asOf }) : null}
          </p>
        ) : null}
      </div>
    </article>
  );
}
