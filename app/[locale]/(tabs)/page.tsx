import type { Metadata } from 'next';
import {
  getDeveloperRepository,
  getEventRepository,
  getProjectRepository,
  type ProjectSummary,
} from '@/data';
import { toBuilding } from '@/components/home/building';
import { BuildingIndex } from '@/components/home/building-index';
import { HomeSearch } from '@/components/home/home-search';
import { HomeBar } from '@/components/layout/home-bar';
import { FinderButton } from '@/components/match/finder-button';
import { JsonLd } from '@/components/seo/json-ld';
import { EventCard } from '@/components/ui/event-card';
import { ModeTabs } from '@/components/ui/mode-tabs';
import { CARD_GRID, CARD_SWIPE, ProjectCard } from '@/components/ui/project-card';
import { SectionBand, SectionHeading } from '@/components/ui/section-band';
import { Link } from '@/i18n/navigation';
import { todayInIndia } from '@/lib/dates';
import { parseMode } from '@/lib/rules';
import { siteJsonLd } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';
import { cn } from '@/lib/utils';
import { getT } from '@/i18n/server';

export const generateMetadata = (): Promise<Metadata> =>
  pageMetadata({
    title: 'GIFT City property listings',
    description: 'Browse residential and commercial projects across GIFT City, Gandhinagar.',
    path: '/',
  });

/** The row of photos under the search. */
const SHOWN = 4;
/** Developers named on Home, those with the most projects first. */
const BUILDERS = 6;
/** Far more than GIFT City has: the map and the index show every building at once. */
const EVERY = 500;

/** The admin's picks first, then the projects that have photos, then the rest. */
function chooseCards(featured: ProjectSummary[], all: ProjectSummary[]): ProjectSummary[] {
  const seen = new Set<string>();
  return [...featured, ...all.filter((p) => p.heroImage), ...all]
    .filter((p) => !seen.has(p.id) && seen.add(p.id))
    .slice(0, SHOWN);
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const mode = parseMode((await searchParams).mode);
  const other = mode === 'commercial' ? 'residential' : 'commercial';
  const t = await getT();
  const projects = getProjectRepository();
  const today = todayInIndia();
  const [here, elsewhere, featured, devs, options, popular, upcoming] = await Promise.all([
    projects.list({ mode, pageSize: EVERY }),
    projects.list({ mode: other, pageSize: EVERY }),
    projects.listFeatured(mode),
    getDeveloperRepository().list(),
    projects.listFilterOptions(mode),
    projects.listPopularSearches(mode),
    getEventRepository().listUpcoming(today),
  ]);

  const count = new Set([...here.items, ...elsewhere.items].map((p) => p.id)).size;
  const cards = chooseCards(
    featured.map((f) => f.project),
    here.items,
  );
  const buildings = here.items
    .map(toBuilding)
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
  const events = upcoming.slice(0, 3);
  const builders = [...devs]
    .sort((a, b) => b.publishedProjectCount - a.publishedProjectCount)
    .slice(0, BUILDERS);

  return (
    <>
      <JsonLd data={siteJsonLd()} />
      <HomeBar />
      <section className="mx-auto w-full max-w-[1280px] px-5 pt-8 pb-12 lg:px-8 lg:pt-14 lg:pb-16">
        <h1 className="text-display text-on-surface">{t('Homes and offices in GIFT City')}</h1>
        <p className="mt-lg text-body-md text-on-surface-variant">
          {t(
            count === 1
              ? '{count} building, listed by block and zone.'
              : '{count} buildings, listed by block and zone.',
            { count },
          )}
        </p>
        {/* One frame: the tabs head the search they switch. */}
        <div className="mt-xl rounded-lg border border-field bg-surface lg:mt-8">
          <div className="flex items-center justify-between gap-lg border-b border-outline-variant pr-[6px] pl-[18px]">
            <ModeTabs
              mode={mode}
              hrefFor={(m) => (m === 'residential' ? '/' : `/?mode=${m}`)}
              className="border-0"
            />
            <FinderButton className="max-sm:hidden" />
          </div>
          <HomeSearch key={mode} mode={mode} blocks={options.blocks} popular={popular} />
        </div>
        <FinderButton className="mt-sm -ml-lg sm:hidden" />

        {cards.length ? (
          <div
            className={cn(
              CARD_GRID,
              // Phones swipe through them; the list below has every building.
              CARD_SWIPE,
              'mt-lg sm:mt-8',
            )}
          >
            {cards.map((p, i) => (
              <ProjectCard key={p.id} project={p} mode={mode} tall priority={i < 2} />
            ))}
          </div>
        ) : null}
      </section>

      {/* With only a handful, the photos above already are every building. */}
      {buildings.length > SHOWN ? (
        <SectionBand className="border-t border-outline-variant">
          <SectionHeading
            title={t('Every building, by zone')}
            href={`/listings?mode=${mode}`}
            actionLabel={t('Open in listings')}
          />
          <BuildingIndex key={mode} buildings={buildings} mode={mode} />
        </SectionBand>
      ) : null}

      {events.length ? (
        <SectionBand className="border-t border-outline-variant">
          <SectionHeading
            title={t('Events in GIFT City')}
            href="/events"
            actionLabel={t('See all')}
          />
          <div className="grid gap-xl lg:grid-cols-3 lg:gap-6">
            {events.map((event) => (
              <EventCard key={event.id} event={event} today={today} compact />
            ))}
          </div>
        </SectionBand>
      ) : null}

      {devs.length ? (
        <SectionBand className="border-t border-outline-variant">
          <SectionHeading
            title={t('Developers')}
            href="/developers"
            actionLabel={t('See all {count}', { count: devs.length })}
          />
          <ul className="-mt-sm grid sm:grid-cols-2 sm:gap-x-10 lg:grid-cols-3">
            {builders.map((d) => (
              <li key={d.id}>
                <Link
                  href={`/developers/${d.slug}`}
                  className="flex min-h-[64px] items-center justify-between gap-lg border-b border-outline-variant text-title-lg text-on-surface hover:text-primary"
                >
                  <span className="min-w-0 truncate">{d.name}</span>
                  <span className="text-body-sm text-on-surface-variant">
                    {d.publishedProjectCount}
                    <span className="sr-only">
                      {' '}
                      {t(d.publishedProjectCount === 1 ? 'project' : 'projects')}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </SectionBand>
      ) : null}
    </>
  );
}
