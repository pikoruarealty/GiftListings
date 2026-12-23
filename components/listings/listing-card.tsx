import { Clock, FileDown, MapPin } from 'lucide-react';
import { DownloadButton } from '@/components/lead/download-button';
import { CallLink } from '@/components/project/contact-links';
import { Area } from '@/components/ui/area-text';
import { Badge } from '@/components/ui/badge';
import { ProjectImage } from '@/components/ui/project-image';
import { ProjectLink } from '@/components/ui/project-link';
import { RegZoneBadge } from '@/components/ui/reg-zone-badge';
import { ReraBadge } from '@/components/ui/rera-badge';
import { SaveButton } from '@/components/ui/save-button';
import { PRICE_ON_REQUEST, formatInrRange, formatMonthYear, formatUpdatedAgo } from '@/lib/format';
import { OFFER_MODE_LABEL, STAGE_LABEL, regZoneTag } from '@/lib/rules';
import { monogram } from '@/lib/placeholders';
import { monthlyLines } from '@/lib/project';
import type { Mode, OfferMode, ProjectSummary } from '@/data/types';

/** The full listing card: photo, developer, headline facts, unit rows, actions. */
export function ListingCard({
  project,
  mode,
  offer,
  priority = false,
  commuteNote = null,
}: {
  project: ProjectSummary;
  mode: Mode;
  /** Buy, Rent or Lease as filtered. Rent and lease lead with the monthly amount. */
  offer?: OfferMode;
  priority?: boolean;
  /** "About 12 min by car to …" when the list was filtered by commute. */
  commuteNote?: string | null;
}) {
  const tag = regZoneTag(project.regZone, project.projectType, mode);
  const possession = formatMonthYear(project.possessionDate);
  const updated = formatUpdatedAgo(project.updatedAt);
  const sale =
    project.priceMinInr == null ? null : formatInrRange(project.priceMinInr, project.priceMaxInr);
  const renting = offer && offer !== 'buy' ? offer : null;
  const range = renting ? project.monthly[renting] : null;
  const headline = renting
    ? range
      ? formatInrRange(range.minInr, range.maxInr)
      : PRICE_ON_REQUEST
    : (sale ?? PRICE_ON_REQUEST);
  const also = renting ? (sale ? [`Buy ${sale}`] : []) : monthlyLines(project);

  return (
    <article className="relative flex flex-col overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest">
      <div className="relative">
        <ProjectImage
          media={project.heroImage}
          alt={`${project.name}, ${project.block.name}`}
          ratio="16 / 10"
          sizes="(min-width: 1280px) 300px, (min-width: 768px) 50vw, 100vw"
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

      <div className="flex flex-1 flex-col gap-sm p-md">
        <div className="flex items-center justify-between gap-sm">
          <p className="flex min-w-0 items-center gap-sm text-body-sm text-on-surface-variant">
            <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-sm bg-primary-tint text-label-sm text-primary">
              {monogram(project.developer.name)}
            </span>
            <span className="truncate">{project.developer.name}</span>
          </p>
          <div className="flex shrink-0 items-center gap-sm">
            <p className="text-label-sm text-on-surface-variant">{updated}</p>
            <RegZoneBadge tag={tag} />
          </div>
        </div>

        <h3 className="flex items-center gap-sm text-title-lg text-on-surface">
          <ProjectLink
            slug={project.slug}
            mode={mode}
            className="min-w-0 truncate after:absolute after:inset-0 after:content-[''] focus-visible:outline-offset-[-2px]"
          >
            {project.name}
          </ProjectLink>
          <ReraBadge registrationNo={project.reraRegistrationNo} />
        </h3>
        <p className="inline-flex items-center gap-xs text-body-sm text-on-surface-variant">
          <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {project.block.name}
            {project.footprint ? ` · ${project.footprint}` : ''}
          </span>
        </p>

        {commuteNote ? (
          <p className="flex items-start gap-xs text-label-md text-primary">
            <Clock className="size-3.5 shrink-0" aria-hidden="true" />
            {commuteNote} (estimate)
          </p>
        ) : null}

        <dl className="flex items-start justify-between gap-md border-t border-outline-variant pt-sm">
          <div className="min-w-0">
            <dt className="text-label-sm text-on-surface-variant">
              {renting ? `${OFFER_MODE_LABEL[renting]} per month` : 'Price'}
            </dt>
            <dd className="text-title-md text-on-surface tabular-nums">{headline}</dd>
            {also.map((line) => (
              <dd key={line} className="text-label-md text-on-surface-variant tabular-nums">
                {line}
              </dd>
            ))}
          </div>
          <div className="shrink-0 text-right">
            <dt className="text-label-sm text-on-surface-variant">
              {possession ? 'Possession' : 'Status'}
            </dt>
            <dd className="text-title-sm text-on-surface">
              {possession ?? STAGE_LABEL[project.stage]}
            </dd>
          </div>
        </dl>

        {project.unitPreview.length ? (
          <div>
            <p className="mb-xs text-label-sm text-on-surface-variant">Carpet area</p>
            <ul className="grid grid-cols-[repeat(auto-fit,minmax(80px,1fr))] gap-xs">
              {project.unitPreview.map((u) => (
                <li key={u.label} className="rounded-md bg-surface-container-low px-sm py-sm">
                  <p className="line-clamp-3 text-label-md text-on-surface-variant">{u.label}</p>
                  <p className="text-title-sm text-on-surface tabular-nums">
                    <Area sqft={u.carpetAreaSqft} />
                  </p>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="relative z-10 mt-auto grid grid-cols-2 gap-sm pt-xs">
          {project.hasBrochure ? (
            <DownloadButton
              project={{ id: project.id, slug: project.slug, name: project.name }}
              want={{ kind: 'brochure' }}
              variant="secondary"
              className="px-sm"
            >
              <FileDown className="size-4" aria-hidden="true" />
              Brochure<span className="sr-only"> of {project.name}</span>
            </DownloadButton>
          ) : null}
          <CallLink
            variant="primary"
            accessibleName={`Call about ${project.name}`}
            className={project.hasBrochure ? undefined : 'col-span-2'}
          />
        </div>
      </div>
    </article>
  );
}
