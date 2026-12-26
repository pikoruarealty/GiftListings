import Link from 'next/link';
import { Check, ChevronRight } from 'lucide-react';
import {
  formatAcres,
  formatDate,
  formatDistanceKm,
  formatInteger,
  formatMonthYear,
  pluralise,
} from '@/lib/format';
import { CONSTRUCTION_LABEL, NEARBY_LABEL, PROJECT_TYPE_LABEL } from '@/lib/rules';
import { factRows } from '@/lib/config/project-facts';
import { asOf } from '@/lib/rules/sources';
import { AmenityIcon } from '@/components/ui/amenity-icon';
import type { ProjectDetail } from '@/data/types';
import { ProjectZoneBadge } from './project-actions';
import { ProjectMap } from './project-map';
import { ProjectSection } from './project-section';

/** Read-only sections that describe the project from the outside in. */

export function OverviewSection({ project }: { project: ProjectDetail }) {
  const floors = project.towers.flatMap((t) => (t.floors == null ? [] : [t.floors]));
  const tiles: [string, React.ReactNode][] = [
    ['Project area', project.landAreaAcres ? formatAcres(project.landAreaAcres) : null],
    ['Total units', project.totalUnits ? formatInteger(project.totalUnits) : null],
    ['Towers', project.towers.length || project.facts.towers || null],
    ['Floors', floors.length ? Math.max(...floors) : (project.facts.floors ?? null)],
    ...factRows(project.facts, project.projectType)
      .filter((f) => f.key !== 'towers' && f.key !== 'floors')
      .map((f): [string, React.ReactNode] => [f.label, f.value]),
    ['Launch date', formatMonthYear(project.launchDate)],
    ['Possession', formatMonthYear(project.possessionDate)],
    ['Property type', PROJECT_TYPE_LABEL[project.projectType]],
    [
      'Zone',
      <span key="zone" className="flex flex-wrap items-center gap-xs">
        Zone {project.block.zoneNo}
        <ProjectZoneBadge regZone={project.regZone} projectType={project.projectType} />
      </span>,
    ],
  ];

  return (
    <ProjectSection id="overview" title="Project overview">
      <dl className="grid grid-cols-2 gap-sm xl:grid-cols-4">
        {tiles
          .filter(([, value]) => value != null)
          .map(([label, value]) => (
            <div key={label} className="rounded-md bg-surface-container-low p-md">
              <dt className="text-label-md text-on-surface-variant">{label}</dt>
              <dd className="text-title-sm text-on-surface">{value}</dd>
            </div>
          ))}
      </dl>
      <p className="max-w-[44rem] text-body-md text-on-surface-variant">{project.overview}</p>
    </ProjectSection>
  );
}

export function HighlightsSection({ highlights }: { highlights: string[] }) {
  return (
    <ProjectSection id="highlights" title="Highlights" tone="tint">
      <ul className="grid gap-sm lg:grid-cols-2">
        {highlights.map((item) => (
          <li key={item} className="flex items-start gap-sm text-body-md text-on-surface">
            <Check className="mt-[2px] size-4 shrink-0 text-primary" aria-hidden="true" />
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
  // The oldest of them: every distance shown is at least this fresh.
  const measured = project.nearbyPlaces.every((p) => p.measuredOn)
    ? project.nearbyPlaces.map((p) => p.measuredOn!).sort()[0]
    : undefined;
  return (
    <ProjectSection id="location" title="Location">
      <p className="text-body-md text-on-surface">
        {project.addressText ?? `${project.block.name}, GIFT City, Gandhinagar`}
        {project.footprint ? ` · ${project.footprint}` : ''}
      </p>
      <ProjectMap project={project} />
      {project.nearbyPlaces.length ? (
        <ul className="divide-y divide-outline-variant rounded-md border border-outline-variant">
          {project.nearbyPlaces.map((place) => (
            <li key={place.id} className="flex items-center justify-between gap-md px-md py-sm">
              <div className="min-w-0">
                <p className="text-title-sm text-on-surface">{place.name}</p>
                <p className="text-label-md text-on-surface-variant">
                  {NEARBY_LABEL[place.category]}
                </p>
              </div>
              <p className="shrink-0 text-right text-title-sm text-primary tabular-nums">
                {formatDistanceKm(place.distanceKm)}
                {place.travelTimeMin ? (
                  <span className="block text-label-md text-on-surface-variant">
                    about {place.travelTimeMin} min{byCar(place) ? ' by car' : ''}
                  </span>
                ) : null}
              </p>
            </li>
          ))}
        </ul>
      ) : null}
      {project.nearbyPlaces.some((p) => p.distanceSource === 'openstreetmap') ? (
        <p className="text-label-md text-on-surface-variant">
          {project.nearbyPlaces.some(byCar)
            ? 'Distances are routes along roads from the middle of the plot: on foot unless marked by car.'
            : 'Metro distance is a walking route along roads, from the middle of the plot.'}{' '}
          {measured ? `Measured as of ${formatDate(measured)}. ` : ''}
          Map data{' '}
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
        className="inline-flex min-h-[44px] items-center gap-xs self-start text-label-lg text-primary hover:underline"
      >
        More in {project.block.name}
        <ChevronRight className="size-4" aria-hidden="true" />
      </Link>
    </ProjectSection>
  );
}

export function TowersSection({ project }: { project: ProjectDetail }) {
  const progressDate = asOf(project.sources, 'construction');
  return (
    <ProjectSection
      id="towers"
      title="Towers"
      tone="warm"
      aside={pluralise(project.towers.length, 'tower')}
    >
      {/* Focusable so a keyboard can scroll the row on narrow screens. */}
      <ul
        tabIndex={0}
        aria-label="Towers"
        className="relative -mx-lg no-scrollbar flex gap-md overflow-x-auto px-lg lg:mx-0 lg:grid lg:grid-cols-2 lg:px-0 xl:grid-cols-3"
      >
        {project.towers.map((tower) => (
          <li
            key={tower.id}
            className="flex w-[240px] shrink-0 flex-col gap-sm rounded-md border border-outline-variant bg-surface-container-lowest p-md lg:w-auto"
          >
            <p className="text-title-lg text-on-surface">{tower.name}</p>
            <p className="text-label-md text-primary">
              {CONSTRUCTION_LABEL[tower.constructionStatus]}
            </p>
            <p className="text-body-sm text-on-surface-variant">
              {[
                tower.floors ? `${tower.floors} floors` : null,
                tower.unitsTotal ? pluralise(tower.unitsTotal, 'unit') : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
            {tower.progressPct != null ? (
              <div>
                <p className="flex justify-between text-label-md text-on-surface-variant">
                  Progress <span className="tabular-nums">{tower.progressPct}%</span>
                </p>
                <div
                  role="progressbar"
                  aria-label={`${tower.name} construction progress`}
                  aria-valuenow={tower.progressPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="mt-xs h-2 overflow-hidden rounded-full bg-surface-container-high"
                >
                  <div className="h-full bg-primary" style={{ width: `${tower.progressPct}%` }} />
                </div>
              </div>
            ) : null}
            {tower.expectedCompletion ? (
              <p className="mt-auto text-label-md text-on-surface-variant">
                {tower.constructionStatus === 'completed' ? 'Completed' : 'Expected'}{' '}
                {formatMonthYear(tower.expectedCompletion)}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
      {progressDate ? (
        <p className="text-label-md text-on-surface-variant">
          Progress as of {formatDate(progressDate)}
        </p>
      ) : null}
    </ProjectSection>
  );
}

export function AmenitiesSection({ project }: { project: ProjectDetail }) {
  return (
    <ProjectSection id="amenities" title="Amenities and specifications">
      <ul className="grid grid-cols-2 gap-sm xl:grid-cols-3">
        {project.amenities.map((a) => (
          <li
            key={a.label}
            className="flex min-h-[40px] items-center gap-sm text-body-md text-on-surface"
          >
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-tint text-primary">
              <AmenityIcon label={a.label} className="size-4" />
            </span>
            {a.label}
          </li>
        ))}
      </ul>
      {project.specifications.length ? (
        <div className="divide-y divide-outline-variant border-y border-outline-variant">
          {project.specifications.map((group, i) => (
            <details key={group.title} open={i === 0} className="group">
              <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-sm text-title-sm text-on-surface">
                {group.title}
                <ChevronRight
                  className="size-4 shrink-0 transition-transform group-open:rotate-90"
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
