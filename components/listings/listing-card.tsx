import { Clock, MapPin } from 'lucide-react';
import { AreaRange, Area } from '@/components/ui/area-text';
import { Badge } from '@/components/ui/badge';
import { ProjectImage } from '@/components/ui/project-image';
import { ProjectLink } from '@/components/ui/project-link';
import { RegZoneBadge } from '@/components/ui/reg-zone-badge';
import { ReraBadge } from '@/components/ui/rera-badge';
import { SaveButton } from '@/components/ui/save-button';
import { PRICE_ON_REQUEST, formatInrRange, formatMonthYear, formatUpdatedAgo } from '@/lib/format';
import { OFFER_MODE_LABEL, STAGE_LABEL, regZoneTag } from '@/lib/rules';
import { monogram } from '@/lib/placeholders';
import type { Mode, ProjectSummary } from '@/data/types';

/** The full listing card: photo, developer, headline facts, unit rows, actions. */
export function ListingCard({
  project,
  mode,
  priority = false,
  commuteNote = null,
}: {
  project: ProjectSummary;
  mode: Mode;
  priority?: boolean;
  /** "About 12 min by car to …" when the list was filtered by commute. */
  commuteNote?: string | null;
}) {
  const tag = regZoneTag(project.regZone, project.projectType, mode);
  const possession = formatMonthYear(project.possessionDate);
  const updated = formatUpdatedAgo(project.updatedAt);
  const price =
    project.priceMinInr == null
      ? PRICE_ON_REQUEST
      : formatInrRange(project.priceMinInr, project.priceMaxInr);
  const others = project.offerModes.filter((m) => m !== 'buy');

  return (
    <article className="relative overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest">
      <div className="relative">
        <ProjectImage
          media={project.heroImage}
          alt={`${project.name}, ${project.block.name}`}
          ratio="16 / 10"
          sizes="(min-width: 1024px) 420px, 100vw"
          priority={priority}
          showImpressionLabel
        />
        <Badge tone="overlay" className="absolute top-sm left-sm">
          {STAGE_LABEL[project.stage]}
        </Badge>
        <SaveButton
          projectId={project.id}
          projectName={project.name}
          className="absolute top-xs right-xs z-10"
        />
        {project.photoCount > 0 ? (
          <span className="absolute right-sm bottom-sm rounded-sm bg-scrim/70 px-sm py-0.5 text-label-sm text-white">
            {project.photoCount} photos
          </span>
        ) : (
          <span className="absolute right-sm bottom-sm rounded-sm bg-surface-container-lowest px-sm py-0.5 text-label-sm text-on-surface-variant">
            No photos uploaded
          </span>
        )}
      </div>

      <div className="flex flex-col gap-sm p-md">
        <div className="flex items-center justify-between gap-sm">
          <p className="flex min-w-0 items-center gap-sm text-body-sm text-on-surface-variant">
            <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-sm bg-primary-tint text-label-sm text-primary">
              {monogram(project.developer.name)}
            </span>
            <span className="truncate">{project.developer.name}</span>
          </p>
          <RegZoneBadge tag={tag} />
        </div>

        <h3 className="flex items-center gap-sm text-title-lg text-on-surface">
          <ProjectLink
            slug={project.slug}
            className="min-w-0 truncate after:absolute after:inset-0 after:content-[''] focus-visible:outline-offset-[-2px]"
          >
            {project.name}
          </ProjectLink>
          <ReraBadge registrationNo={project.reraRegistrationNo} />
        </h3>
        <p className="inline-flex items-center gap-xs text-body-sm text-on-surface-variant">
          <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {project.configurationLabels.slice(0, 3).join(', ')} · {project.block.name}
            {project.footprint ? ` · ${project.footprint}` : ''}
          </span>
        </p>

        {commuteNote ? (
          <p className="flex items-start gap-xs text-label-md text-primary">
            <Clock className="size-3.5 shrink-0" aria-hidden="true" />
            {commuteNote} (estimate)
          </p>
        ) : null}

        <dl className="grid grid-cols-3 gap-md border-t border-outline-variant pt-sm">
          <div>
            <dt className="text-label-sm text-on-surface-variant">Price</dt>
            <dd className="text-title-sm text-on-surface tabular-nums">{price}</dd>
          </div>
          <div>
            <dt className="text-label-sm text-on-surface-variant">Carpet area</dt>
            <dd className="text-title-sm text-on-surface tabular-nums">
              <AreaRange min={project.areaMinSqft} max={project.areaMaxSqft} />
            </dd>
          </div>
          <div>
            <dt className="text-label-sm text-on-surface-variant">
              {possession ? 'Possession' : 'Status'}
            </dt>
            <dd className="text-title-sm text-on-surface">
              {possession ?? STAGE_LABEL[project.stage]}
            </dd>
          </div>
        </dl>

        {project.unitPreview.length ? (
          <ul className="rounded-md bg-surface-container-low px-md py-xs">
            {project.unitPreview.map((u) => (
              <li
                key={u.label}
                className="flex items-baseline justify-between gap-sm py-xs text-body-sm tabular-nums"
              >
                <span className="w-1/3 truncate text-title-sm text-on-surface">{u.label}</span>
                <span className="flex-1 text-on-surface-variant">
                  <Area sqft={u.carpetAreaSqft} />
                </span>
                <span className="text-title-sm text-on-surface">
                  {u.priceMinInr == null
                    ? PRICE_ON_REQUEST
                    : formatInrRange(u.priceMinInr, u.priceMaxInr)}
                </span>
              </li>
            ))}
          </ul>
        ) : null}

        {others.length ? (
          <p className="text-label-md text-on-surface-variant">
            {others.map((m) => OFFER_MODE_LABEL[m]).join(', ')}: {PRICE_ON_REQUEST}
          </p>
        ) : null}

        <div className="flex items-center justify-between gap-sm pt-xs">
          <p className="text-label-sm text-on-surface-variant">{updated}</p>
          <div className="relative z-10 flex gap-sm">
            {/* Phase 2B: these open the price-details lead sheet. */}
            <ProjectLink
              slug={project.slug}
              className="inline-flex min-h-[44px] items-center rounded-md border border-primary px-md text-label-md text-primary hover:bg-primary-tint"
            >
              View price<span className="sr-only"> for {project.name}</span>
            </ProjectLink>
            <ProjectLink
              slug={project.slug}
              className="inline-flex min-h-[44px] items-center rounded-md bg-primary px-md text-label-md text-on-primary hover:bg-[#0b4d5b]"
            >
              Contact<span className="sr-only"> about {project.name}</span>
            </ProjectLink>
          </div>
        </div>
      </div>
    </article>
  );
}
