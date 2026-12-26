import { AreaRange, Rate } from '@/components/ui/area-text';
import { ProjectImage } from '@/components/ui/project-image';
import { ProjectLink } from '@/components/ui/project-link';
import { ReraBadge } from '@/components/ui/rera-badge';
import { RegZoneBadge } from '@/components/ui/reg-zone-badge';
import { regZoneTag } from '@/lib/rules';
import type { Mode, ProjectSummary } from '@/data/types';
import { CARD_HOVER } from '@/components/ui/card-hover';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/t';

export function CommercialTowerCard({ project, mode }: { project: ProjectSummary; mode: Mode }) {
  const t = useT();
  const tag = regZoneTag(project.regZone, project.projectType, mode);
  return (
    <ProjectLink
      slug={project.slug}
      mode={mode}
      className={cn(
        'flex w-64 shrink-0 flex-col overflow-hidden rounded-md border border-outline-variant bg-surface-container-lowest lg:w-auto lg:flex-row lg:rounded-xl',
        CARD_HOVER,
      )}
    >
      <ProjectImage
        media={project.heroImage}
        alt={`${project.name} exterior`}
        ratio="3 / 2"
        sizes="(min-width: 1024px) 240px, 256px"
        className="w-full shrink-0 lg:h-auto lg:w-[240px]"
      />
      <div className="flex flex-1 flex-col justify-between gap-xs p-md">
        <div>
          <div className="mb-xs flex items-center gap-xs">
            <RegZoneBadge tag={tag} />
            <ReraBadge registrationNo={project.reraRegistrationNo} />
          </div>
          <h3 className="text-title-lg text-on-surface">{project.name}</h3>
          <p className="text-body-sm text-on-surface-variant">
            {t('by {name}', { name: project.developer.name })}
          </p>
        </div>
        <div className="flex items-baseline justify-between gap-xs border-t border-outline-variant pt-sm">
          <p className="text-body-sm text-on-surface-variant tabular-nums">
            <AreaRange min={project.areaMinSqft} max={project.areaMaxSqft} />
          </p>
          {project.ratePerSqftMinInr ? (
            <span className="shrink-0 text-title-md whitespace-nowrap text-primary tabular-nums">
              <Rate ratePerSqftInr={project.ratePerSqftMinInr} />
            </span>
          ) : null}
        </div>
      </div>
    </ProjectLink>
  );
}
