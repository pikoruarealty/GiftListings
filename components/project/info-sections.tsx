import { Link } from '@/i18n/navigation';
import { Check, ChevronDown, Map as MapIcon } from 'lucide-react';
import {
  formatAcres,
  formatDate,
  formatDistanceKm,
  formatInteger,
  formatMonthYear,
} from '@/lib/format';
import { CONSTRUCTION_LABEL, NEARBY_LABEL, PROJECT_TYPE_LABEL, STAGE_LABEL } from '@/lib/rules';
import { factRows } from '@/lib/config/project-facts';
import { asOf } from '@/lib/rules/sources';
import { HOME_ELIGIBILITY, HOME_TENURE } from '@/lib/config/gift-city';
import { minMax, unitTypesOf, unitTypesText } from '@/lib/project';
import { MODE_UNIT_KINDS } from '@/lib/search-options';
import { AmenityIcon } from '@/components/ui/amenity-icon';
import { AreaRange } from '@/components/ui/area-text';
import { AreaUnitToggle } from '@/components/ui/area-unit-toggle';
import { buttonVariants } from '@/components/ui/button';
import type { ProjectDetail } from '@/data/types';
import { ProjectMap } from './project-map';
import { ProjectSection } from './project-section';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';

/** Read-only sections that describe the project from the outside in. */

/** One fact, label over value, with no box around it. */
function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-body-sm text-on-surface-variant">{label}</dt>
      <dd className="text-title-lg break-words text-on-surface tabular-nums">{children}</dd>
    </div>
  );
}

export function OverviewSection({ project }: { project: ProjectDetail }) {
  const t = useT();
  const units = project.configurations;
  const carpet = minMax(units.flatMap((u) => [u.carpetAreaSqft, u.carpetAreaMaxSqft]));
  const superBuilt = minMax(units.map((u) => u.superBuiltUpAreaSqft));
  const floors = project.towers.flatMap((t) => (t.floors == null ? [] : [t.floors]));
  const hasHomes = units.some((u) => MODE_UNIT_KINDS.residential.includes(u.unitKind));
  const facts: [string, React.ReactNode][] = [
    [
      t(units.every((u) => u.areaIsCarpet) ? 'Carpet area' : 'Area'),
      carpet.min != null ? <AreaRange min={carpet.min} max={carpet.max} /> : null,
    ],
    [
      t('Super built-up area'),
      superBuilt.min != null ? <AreaRange min={superBuilt.min} max={superBuilt.max} /> : null,
    ],
    [t('Unit types'), unitTypesText(unitTypesOf(units), t) || null],
    [t('Status'), t(STAGE_LABEL[project.stage])],
    [t('Possession'), localWords(formatMonthYear(project.possessionDate), t)],
    [t('Launch date'), localWords(formatMonthYear(project.launchDate), t)],
    [t('Tenure'), hasHomes ? t(HOME_TENURE) : null],
    [t('Who can live here'), hasHomes ? t(HOME_ELIGIBILITY) : null],
    [t('Total units'), project.totalUnits ? formatInteger(project.totalUnits) : null],
    [t('Towers'), project.towers.length || project.facts.towers || null],
    [t('Floors'), floors.length ? Math.max(...floors) : (project.facts.floors ?? null)],
    [
      t('Project area'),
      project.landAreaAcres ? localWords(formatAcres(project.landAreaAcres), t) : null,
    ],
    ...factRows(project.facts, project.projectType)
      .filter((f) => f.key !== 'towers' && f.key !== 'floors')
      .map((f): [string, React.ReactNode] => [t(f.label), t(f.value)]),
    [t('Property type'), t(PROJECT_TYPE_LABEL[project.projectType])],
  ];

  return (
    <ProjectSection id="overview" title={t('Project overview')} aside={<AreaUnitToggle />}>
      <p className="max-w-[44rem] text-body-md text-on-surface">{project.overview}</p>
      <dl className="grid grid-cols-2 gap-x-lg gap-y-xl sm:grid-cols-3">
        {facts
          .filter(([, value]) => value != null)
          .map(([label, value]) => (
            <Fact key={label} label={label}>
              {value}
            </Fact>
          ))}
      </dl>
    </ProjectSection>
  );
}

export function HighlightsSection({ highlights }: { highlights: string[] }) {
  const t = useT();
  return (
    <ProjectSection id="highlights" title={t('Highlights')}>
      <ul className="grid gap-x-xl gap-y-md lg:grid-cols-2">
        {highlights.map((item) => (
          <li key={item} className="flex items-start gap-sm text-body-md text-on-surface">
            <Check
              className="mt-[3px] size-4 shrink-0 text-on-surface-variant"
              aria-hidden="true"
            />
            {item}
          </li>
        ))}
      </ul>
    </ProjectSection>
  );
}

/** Places added by hand are routed by car; the metro and the landmark on foot. */
const byCar = (place: ProjectDetail['nearbyPlaces'][number]) =>
  place.distanceSource === 'openstreetmap' &&
  place.category !== 'metro' &&
  place.category !== 'landmark';

export function LocationSection({ project }: { project: ProjectDetail }) {
  const t = useT();
  // The oldest of them: every distance shown is at least this fresh.
  const measured = project.nearbyPlaces.every((p) => p.measuredOn)
    ? project.nearbyPlaces.map((p) => p.measuredOn!).sort()[0]
    : undefined;
  return (
    <ProjectSection id="location" title={t('Location')}>
      <p className="text-body-md text-on-surface">
        {project.addressText ??
          `${t('Block {block}, Zone {zone}', {
            block: project.block.blockNo,
            zone: project.block.zoneNo,
          })}, ${t('GIFT City')}, ${t('Gandhinagar')}`}
        {project.footprint ? `, ${project.footprint}` : ''}
      </p>
      <ProjectMap project={project} />
      {project.nearbyPlaces.length ? (
        <ul className="grid border-t border-outline-variant lg:grid-cols-2 lg:gap-x-12">
          {project.nearbyPlaces.map((place) => (
            <li
              key={place.id}
              className="flex items-center justify-between gap-md border-b border-outline-variant py-md"
            >
              <div className="min-w-0">
                <p className="text-title-lg text-on-surface">{t(place.name)}</p>
                <p className="text-body-sm text-on-surface-variant">
                  {t(NEARBY_LABEL[place.category])}
                </p>
              </div>
              <p className="shrink-0 text-right text-title-lg text-on-surface tabular-nums">
                {localWords(formatDistanceKm(place.distanceKm), t)}
                {place.travelTimeMin ? (
                  <span className="block text-body-sm text-on-surface-variant">
                    {t(byCar(place) ? 'about {minutes} min by car' : 'about {minutes} min', {
                      minutes: place.travelTimeMin,
                    })}
                  </span>
                ) : null}
              </p>
            </li>
          ))}
        </ul>
      ) : null}
      {project.nearbyPlaces.some((p) => p.distanceSource === 'openstreetmap') ? (
        <p className="text-body-sm text-on-surface-variant">
          {t(
            project.nearbyPlaces.some(byCar)
              ? 'Distances are routes along roads from the middle of the plot: on foot unless marked by car.'
              : 'Metro distance is a walking route along roads, from the middle of the plot.',
          )}{' '}
          {measured
            ? `${t('Measured as of {date}.', { date: localWords(formatDate(measured), t) ?? '' })} `
            : ''}
          {t('Map data')}{' '}
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline"
          >
            © OpenStreetMap contributors
          </a>
          .
        </p>
      ) : null}
      <Link
        href={`/blocks/${project.block.slug}`}
        className={buttonVariants({ variant: 'secondary', className: 'self-start' })}
      >
        <MapIcon className="size-4" aria-hidden="true" />
        {t('More in {place}', {
          place: t('Block {block}, Zone {zone}', {
            block: project.block.blockNo,
            zone: project.block.zoneNo,
          }),
        })}
      </Link>
    </ProjectSection>
  );
}

export function TowersSection({ project }: { project: ProjectDetail }) {
  const t = useT();
  const progressDate = asOf(project.sources, 'construction');
  return (
    <ProjectSection
      id="towers"
      title={t('Towers')}
      aside={t(project.towers.length === 1 ? '{count} tower' : '{count} towers', {
        count: project.towers.length,
      })}
    >
      <ul className="border-t border-outline-variant">
        {project.towers.map((tower) => (
          <li
            key={tower.id}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-lg gap-y-xs border-b border-outline-variant py-md text-body-sm text-on-surface-variant last:border-b-0 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)]"
          >
            <p className="min-w-0">
              <span className="block text-title-lg text-on-surface">{tower.name}</span>
              {[
                tower.floors ? t('{count} floors', { count: tower.floors }) : null,
                tower.unitsTotal
                  ? t(tower.unitsTotal === 1 ? '{count} unit' : '{count} units', {
                      count: formatInteger(tower.unitsTotal),
                    })
                  : null,
              ]
                .filter(Boolean)
                .join(', ')}
            </p>
            <p className="max-sm:text-right">
              <span className="block text-on-surface">
                {t(CONSTRUCTION_LABEL[tower.constructionStatus])}
              </span>
              {tower.expectedCompletion ? (
                <>
                  {t(tower.constructionStatus === 'completed' ? 'Completed' : 'Expected')}{' '}
                  {localWords(formatMonthYear(tower.expectedCompletion), t)}
                </>
              ) : null}
            </p>
            {tower.progressPct != null ? (
              <div className="flex items-center gap-md max-sm:col-span-2">
                <div
                  role="progressbar"
                  aria-label={t('{name} construction progress', { name: tower.name })}
                  aria-valuenow={tower.progressPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-container-high"
                >
                  <div className="h-full bg-primary" style={{ width: `${tower.progressPct}%` }} />
                </div>
                <span className="text-on-surface tabular-nums">{tower.progressPct}%</span>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      {progressDate ? (
        <p className="text-body-sm text-on-surface-variant">
          {t('Progress as of {date}', { date: localWords(formatDate(progressDate), t) ?? '' })}
        </p>
      ) : null}
    </ProjectSection>
  );
}

export function AmenitiesSection({ project }: { project: ProjectDetail }) {
  const t = useT();
  return (
    <ProjectSection id="amenities" title={t('Amenities and specifications')}>
      <ul className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-x-lg gap-y-md lg:grid-cols-[repeat(3,minmax(0,1fr))]">
        {project.amenities.map((a) => (
          <li
            key={a.label}
            className="flex min-h-[32px] items-center gap-md text-body-md text-on-surface"
          >
            <AmenityIcon label={a.label} className="size-5 shrink-0 text-on-surface-variant" />
            {a.shown ?? t(a.label)}
          </li>
        ))}
      </ul>
      {project.specifications.length ? (
        <div className="divide-y divide-outline-variant border-t border-outline-variant">
          {project.specifications.map((group, i) => (
            <details key={group.title} open={i === 0} className="group">
              <summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-lg text-title-lg text-on-surface hover:text-primary">
                {group.title}
                <ChevronDown
                  className="size-5 shrink-0 text-on-surface-variant transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <ul className="list-disc pb-md pl-xl text-body-md text-on-surface-variant">
                {group.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      ) : null}
    </ProjectSection>
  );
}
