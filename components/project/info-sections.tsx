import { Link } from '@/i18n/navigation';
import { Check, ChevronDown, Map as MapIcon } from 'lucide-react';
import {
  formatAcres,
  formatDate,
  formatDistanceKm,
  formatInteger,
  formatMonthYear,
  PRICE_ON_REQUEST,
} from '@/lib/format';
import {
  CONSTRUCTION_LABEL,
  NEARBY_LABEL,
  OFFER_MODE_LABEL,
  PROJECT_TYPE_LABEL,
  STAGE_LABEL,
} from '@/lib/rules';
import { floorRangeLabel } from '@/lib/floors';
import { spacesOf, type Space } from '@/lib/spaces';
import { MoneyRange, RateNote } from '@/components/ui/money';
import { factRows } from '@/lib/config/project-facts';
import { asOf } from '@/lib/rules/sources';
import { HOME_ELIGIBILITY, HOME_TENURE } from '@/lib/config/gift-city';
import { minMax, unitTypesOf, unitTypesText } from '@/lib/project';
import { MODE_UNIT_KINDS } from '@/lib/search-options';
import { AmenityIcon } from '@/components/ui/amenity-icon';
import { AreaRange } from '@/components/ui/area-text';
import { ReraInfo } from '@/components/ui/rera-area';
import { AreaUnitToggle } from '@/components/ui/area-unit-toggle';
import { buttonVariants } from '@/components/ui/button';
import type { ProjectDetail, UnitKind } from '@/data/types';
import { ProjectMap } from './project-map';
import { ProjectSection } from './project-section';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';

/** Read-only sections that describe the project from the outside in. */

type Row = [label: string, value: React.ReactNode];

const known = (rows: Row[]) => rows.filter(([, value]) => value != null);

/** A named list of facts, one to a line: name on the left, value on the right. */
function FactGroup({
  title,
  level: Heading = 'h3',
  rows,
}: {
  title: string;
  level?: 'h3' | 'h4';
  rows: Row[];
}) {
  if (!rows.length) return null;
  return (
    <div className="min-w-0">
      <Heading className="pb-sm text-title-md text-on-surface">{title}</Heading>
      <dl className="divide-y divide-outline-variant border-t border-outline-variant">
        {rows.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-md py-md">
            <dt className="text-body-md text-on-surface-variant">{label}</dt>
            <dd className="text-body-md font-semibold break-words text-on-surface tabular-nums">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** A few facts large, two to a row: what is read first. */
function KeyFacts({ rows }: { rows: Row[] }) {
  if (!rows.length) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-lg gap-y-9">
      {rows.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-body-sm text-on-surface-variant">{label}</dt>
          <dd className="mt-sm text-title-lg break-words text-on-surface tabular-nums lg:text-headline-md">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

const SPACE_TITLE: Record<UnitKind, string> = {
  office: 'Offices',
  retail_showroom: 'Shops and showrooms',
  restaurant: 'Restaurants',
  full_floor_plate: 'Floor plates',
  coworking_managed: 'Managed offices',
  apartment: 'Apartments',
  penthouse: 'Penthouses',
  hospitality_unit: 'Hotel units',
};

/**
 * In the order asked for (user, 2026-12-30): plot, towers, storeys and units; then each kind of
 * space with its number, sizes, floors and price; then possession. The rest follows.
 */
export function OverviewSection({ project }: { project: ProjectDetail }) {
  const t = useT();
  const units = project.configurations;
  const superBuilt = minMax(units.map((u) => u.superBuiltUpAreaSqft));
  const floors = project.towers.flatMap((t) => (t.floors == null ? [] : [t.floors]));
  const hasHomes = units.some((u) => MODE_UNIT_KINDS.residential.includes(u.unitKind));
  const spaces = spacesOf(units, project.floorGroups);
  const date = localWords(formatMonthYear(project.possessionDate), t);
  const ready = project.stage === 'ready_to_move';
  // A typical floor's size, as the brochure gives it, where no floor plate is listed as a unit.
  const plate = spaces.some((s) => s.kind === 'full_floor_plate')
    ? null
    : (project.facts.floor_plate ?? null);

  const lead = known([
    [
      t('Plot size'),
      project.landAreaAcres ? localWords(formatAcres(project.landAreaAcres), t) : null,
    ],
    [t('Towers'), project.towers.length || project.facts.towers || null],
    [t('Storeys'), floors.length ? Math.max(...floors) : (project.facts.floors ?? null)],
    [t('Total units'), project.totalUnits ? formatInteger(project.totalUnits) : null],
  ]);

  const rowsOf = (s: Space): Row[] =>
    known([
      [
        t('Type'),
        s.units.some((u) => u.bedrooms != null)
          ? unitTypesText(unitTypesOf(s.units.filter((u) => u.bedrooms != null)), t)
          : null,
      ],
      [t('Number'), s.count == null ? null : formatInteger(s.count)],
      [
        t('RERA area'),
        s.rera ? (
          <div key="rera" className="whitespace-nowrap">
            <AreaRange min={s.rera.min} max={s.rera.max} />
            <span className="ml-[10px]">
              <ReraInfo />
            </span>
          </div>
        ) : null,
      ],
      [
        t(s.areaIsCarpet ? 'Carpet area' : 'Area'),
        <AreaRange key="size" min={s.sizeMin} max={s.sizeMax} />,
      ],
      [
        t('Balcony and terrace'),
        s.rera ? <AreaRange key="balcony" min={s.rera.balconyMin} max={s.rera.balconyMax} /> : null,
      ],
      [t('Floors'), s.floors ? floorRangeLabel(s.floors.from, s.floors.to) : null],
      [
        t('Price'),
        s.forSale ? (
          s.sale ? (
            <MoneyRange key="price" min={s.sale.min} max={s.sale.max} />
          ) : (
            t(PRICE_ON_REQUEST)
          )
        ) : null,
      ],
      [
        t('{offer} per month', {
          offer: s.monthly.map((m) => t(OFFER_MODE_LABEL[m])).join(' / '),
        }),
        s.monthly.length ? (
          s.rent ? (
            <MoneyRange key="rent" min={s.rent.min} max={s.rent.max} />
          ) : (
            t(PRICE_ON_REQUEST)
          )
        ) : null,
      ],
    ]);

  const about = known([
    [
      t('Property type'),
      [
        t(PROJECT_TYPE_LABEL[project.projectType]),
        spaces.map((s) => t(SPACE_TITLE[s.kind])).join(', '),
      ]
        .filter(Boolean)
        .join(': '),
    ],
    // Without a date, Possession already says the stage.
    [t('Status'), date && !ready ? t(STAGE_LABEL[project.stage]) : null],
    ...factRows(project.facts, project.projectType)
      .filter((f) => !['towers', 'floors', 'floor_plate'].includes(f.key))
      .map((f): Row => [t(f.label), t(f.value)]),
    [
      t('Super built-up area'),
      superBuilt.min != null ? <AreaRange min={superBuilt.min} max={superBuilt.max} /> : null,
    ],
    [t('Launch date'), localWords(formatMonthYear(project.launchDate), t)],
  ]);
  const living = known([
    [t('Tenure'), hasHomes ? t(HOME_TENURE) : null],
    [t('Who can live here'), hasHomes ? t(HOME_ELIGIBILITY) : null],
  ]);

  return (
    <ProjectSection id="overview" title={t('Project overview')} aside={<AreaUnitToggle />}>
      <KeyFacts rows={lead} />
      {spaces.length || plate ? (
        <div className="mt-md">
          <h3 className="pb-lg text-title-lg text-on-surface">{t('Spaces')}</h3>
          <div className="grid items-start gap-x-12 gap-y-9 lg:grid-cols-2">
            {spaces.map((s) => (
              <FactGroup key={s.kind} level="h4" title={t(SPACE_TITLE[s.kind])} rows={rowsOf(s)} />
            ))}
            {plate ? (
              <FactGroup level="h4" title={t('Floor plates')} rows={[[t('Size'), t(plate)]]} />
            ) : null}
          </div>
          {spaces.some((s) => s.sale || s.rent) ? <RateNote className="mt-md" /> : null}
        </div>
      ) : null}
      <div className="mt-md">
        <KeyFacts
          rows={[[t('Possession'), ready || !date ? t(STAGE_LABEL[project.stage]) : date]]}
        />
      </div>
      <div className="mt-md grid items-start gap-x-12 gap-y-9 lg:grid-cols-2">
        <FactGroup title={t('More about the building')} rows={about} />
        <FactGroup title={t('Living here')} rows={living} />
      </div>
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
