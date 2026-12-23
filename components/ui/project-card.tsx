import { MapPin } from 'lucide-react';
import { formatInrRange, formatMonthYear, PRICE_ON_REQUEST } from '@/lib/format';
import { monthlyLine } from '@/lib/project';
import { regZoneTag, STAGE_LABEL } from '@/lib/rules';
import { cn } from '@/lib/utils';
import type { Mode, ProjectSummary } from '@/data/types';
import { Badge } from './badge';
import { ProjectImage } from './project-image';
import { ProjectLink } from './project-link';
import { RegZoneBadge } from './reg-zone-badge';
import { SaveButton } from './save-button';
import { SizeLine } from './size-line';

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
  const tag = regZoneTag(project.regZone, project.projectType, mode);
  const row = variant === 'row';
  const possession = formatMonthYear(project.possessionDate);
  const monthly = monthlyLine(project, mode);

  return (
    <article
      className={cn(
        'relative flex overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest',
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
          {STAGE_LABEL[project.stage]}
        </Badge>
        <SaveButton
          projectId={project.id}
          projectName={project.name}
          className="absolute top-xs right-xs z-10"
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-xs p-md">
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
        {/* The zone tag sits with the location; the row is as tall with it as without. */}
        <div className="flex min-h-[24px] items-center justify-between gap-sm">
          <p className="inline-flex min-w-0 items-center gap-xs text-body-sm text-on-surface-variant">
            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {project.block.name}
              {project.footprint && !tag ? ` · ${project.footprint}` : ''}
            </span>
          </p>
          <RegZoneBadge tag={tag} />
        </div>
        <SizeLine project={project} />
        <div className="mt-auto flex flex-wrap items-baseline justify-between gap-x-md pt-xs">
          <p className="text-title-lg text-primary">
            {project.priceMinInr == null
              ? PRICE_ON_REQUEST
              : formatInrRange(project.priceMinInr, project.priceMaxInr)}
          </p>
          {possession ? (
            <p className="text-label-md text-on-surface-variant">Possession {possession}</p>
          ) : null}
        </div>
        {monthly ? (
          <p className="text-label-md text-on-surface-variant tabular-nums">{monthly}</p>
        ) : null}
      </div>
    </article>
  );
}
