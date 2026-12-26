import { Clock, FileText } from 'lucide-react';
import { MatchLines } from '@/components/listings/match-lines';
import { ViewFileLink } from '@/components/lead/view-file-link';
import { CallLink } from '@/components/project/contact-links';
import { Badge } from '@/components/ui/badge';
import { ProjectImage } from '@/components/ui/project-image';
import { ProjectLink } from '@/components/ui/project-link';
import { LocationLine } from '@/components/ui/location-line';
import { ReraBadge } from '@/components/ui/rera-badge';
import { Stamp } from '@/components/ui/stamp';
import { SaveButton } from '@/components/ui/save-button';
import { SizeLine } from '@/components/ui/size-line';
import { formatMonthYear, formatUpdatedAgo } from '@/lib/format';
import { OFFER_MODE_LABEL, STAGE_LABEL, regZoneTag } from '@/lib/rules';
import { monogram } from '@/lib/placeholders';
import { monthlyLine } from '@/lib/project';
import { Monthly, MoneyRange } from '@/components/ui/money';
import type { Mode, OfferMode, ProjectSummary } from '@/data/types';
import { CARD_HOVER } from '@/components/ui/card-hover';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';

/** The full listing card: photo, developer, headline facts, sizes, actions. */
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
  const t = useT();
  const tag = regZoneTag(project.regZone, project.projectType, mode);
  const possession = localWords(formatMonthYear(project.possessionDate), t);
  const updated = formatUpdatedAgo(project.updatedAt, undefined, t);
  const sale =
    project.priceMinInr == null ? null : (
      <MoneyRange min={project.priceMinInr} max={project.priceMaxInr} />
    );
  const renting = offer && offer !== 'buy' ? offer : null;
  const range = renting ? project.monthly[renting] : null;
  const headline = renting ? (
    <MoneyRange min={range?.minInr ?? null} max={range?.maxInr ?? null} />
  ) : (
    <MoneyRange min={project.priceMinInr} max={project.priceMaxInr} />
  );
  const also = renting ? (
    sale ? (
      <>
        {t('Buy')} {sale}
      </>
    ) : null
  ) : monthlyLine(project, mode) ? (
    <Monthly project={project} mode={mode} />
  ) : null;

  return (
    <article
      className={cn(
        'relative flex flex-col overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest',
        CARD_HOVER,
      )}
    >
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
          {t(STAGE_LABEL[project.stage])}
        </Badge>
        {project.certified ? (
          <Stamp kind="certified" className="absolute bottom-[34px] left-xs size-[64px]" />
        ) : null}
        <SaveButton
          projectId={project.id}
          projectName={project.name}
          className="absolute top-xs right-xs z-10"
        />
        {project.photoCount > 0 ? (
          <span className="absolute right-sm bottom-sm rounded-sm bg-scrim/70 px-sm py-0.5 text-label-sm text-white">
            {t(project.photoCount === 1 ? '{count} photo' : '{count} photos', {
              count: project.photoCount,
            })}
          </span>
        ) : (
          <span className="absolute right-sm bottom-sm rounded-sm bg-surface-container-lowest px-sm py-0.5 text-label-sm text-on-surface-variant">
            {t('No photos uploaded')}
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
          <p className="shrink-0 text-label-sm text-on-surface-variant">{updated}</p>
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
        <LocationLine project={project} tag={tag} />

        {commuteNote ? (
          <p className="flex items-start gap-xs text-label-md text-primary">
            <Clock className="size-3.5 shrink-0" aria-hidden="true" />
            {t('{journey} (estimate)', { journey: commuteNote })}
          </p>
        ) : null}

        {project.match ? <MatchLines points={project.match} /> : null}

        <dl className="flex items-start justify-between gap-md border-t border-outline-variant pt-sm">
          {/* Room for the second price line, so a sale-only card is no shorter than the rest. */}
          <div className="min-h-[56px] min-w-0">
            <dt className="text-label-sm text-on-surface-variant">
              {renting
                ? t('{offer} per month', { offer: t(OFFER_MODE_LABEL[renting]) })
                : t('Price')}
              {project.priceAsOf && (renting || project.priceMinInr != null)
                ? `, ${t('as of {date}', { date: localWords(formatMonthYear(project.priceAsOf), t) ?? '' })}`
                : null}
            </dt>
            <dd className="text-title-md text-on-surface tabular-nums">{headline}</dd>
            {also ? (
              <dd className="text-label-md text-on-surface-variant tabular-nums">{also}</dd>
            ) : null}
          </div>
          <div className="shrink-0 text-right">
            <dt className="text-label-sm text-on-surface-variant">
              {t(possession ? 'Possession' : 'Status')}
            </dt>
            <dd className="text-title-sm text-on-surface">
              {possession ?? t(STAGE_LABEL[project.stage])}
            </dd>
          </div>
        </dl>

        <SizeLine project={project} className="border-t border-outline-variant pt-sm" />

        <div className="relative z-10 mt-auto grid grid-cols-2 gap-sm pt-xs">
          {project.hasBrochure ? (
            <ViewFileLink
              project={{ id: project.id, slug: project.slug, name: project.name }}
              want={{ kind: 'brochure' }}
              variant="secondary"
              className="px-sm"
            >
              <FileText className="size-4" aria-hidden="true" />
              {t('Brochure')}
              <span className="sr-only"> {project.name}</span>
            </ViewFileLink>
          ) : null}
          <CallLink
            project={project.slug}
            variant="primary"
            accessibleName={t('Call about {name}', { name: project.name })}
            className={project.hasBrochure ? undefined : 'col-span-2'}
          />
        </div>
      </div>
    </article>
  );
}
