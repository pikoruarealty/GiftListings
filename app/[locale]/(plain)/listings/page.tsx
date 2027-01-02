import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Metadata } from 'next';
import { Fragment } from 'react';
import { Link } from '@/i18n/navigation';
import {
  getBlockRepository,
  getCommuteService,
  getDeveloperRepository,
  getProjectRepository,
} from '@/data';
import { AdSlot } from '@/components/ads/ad-slot';
import { AlertPrompt } from '@/components/alerts/alert-prompt';
import { BackHeader } from '@/components/layout/back-header';
import { ActiveFilters } from '@/components/listings/active-filters';
import { ModeTabs } from '@/components/ui/mode-tabs';
import { CARD_GRID, ProjectCard } from '@/components/ui/project-card';
import { RateNote } from '@/components/ui/money';
import { FiltersButton } from '@/components/listings/filters-button';
import { QuickFilters } from '@/components/listings/quick-filters';
import { ListingSearch } from '@/components/listings/listing-search';
import { SortSelect } from '@/components/listings/sort-select';
import { RememberSearch } from '@/components/search/remember-search';
import { FinderButton } from '@/components/match/finder-button';
import { RequirementsLink } from '@/components/requirements/requirements-link';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { EmptyState } from '@/components/ui/empty-state';
import { buttonVariants } from '@/components/ui/button';
import { activeFilters } from '@/lib/active-filters';
import { alertChannels } from '@/lib/alerts/config';
import { commuteText } from '@/lib/commute-labels';
import {
  listingsHref,
  parseListingsParams,
  toProjectQuery,
  type RawParams,
} from '@/lib/listings-params';
import { OFFER_MODE_LABEL } from '@/lib/rules';
import { pageMetadata } from '@/lib/seo/metadata';
import { formatInr } from '@/lib/format';
import type { Mode } from '@/data';
import { cn } from '@/lib/utils';
import { getT } from '@/i18n/server';
import { localPlace, localWords } from '@/i18n/words';

type Props = { searchParams: Promise<RawParams> };

/** A banner comes after this many buildings: a whole row on a wide screen. */
const BEFORE_AD = 4;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const p = parseListingsParams(await searchParams);
  const commercial = p.mode === 'commercial';
  // Filtered views are not separate pages for search engines: one canonical, filtered ones noindex.
  const filtered = listingsHref(p) !== '/listings';
  return pageMetadata({
    title: commercial ? 'Commercial projects in GIFT City' : 'Residential projects in GIFT City',
    description: commercial
      ? 'Browse commercial projects across GIFT City, Gandhinagar.'
      : 'Browse residential projects across GIFT City, Gandhinagar.',
    path: '/listings',
    noindex: filtered,
    follow: true,
  });
}

/** A short piece of the address, shown back to the visitor. */
const shown = (value: RawParams[string]) => (typeof value === 'string' ? value.slice(0, 200) : '');

export default async function ListingsPage({ searchParams }: Props) {
  const raw = await searchParams;
  const p = parseListingsParams(raw);
  // Set when words in a typed search could not be used.
  const unused = shown(raw.unused);
  const projects = getProjectRepository();
  const [options, destinations, blocks, developer] = await Promise.all([
    projects.listFilterOptions(p.mode),
    getCommuteService().listDestinations(),
    Promise.all(p.blockSlugs.map((slug) => getBlockRepository().getBySlug(slug, p.mode))),
    p.developerSlug ? getDeveloperRepository().getBySlug(p.developerSlug) : null,
  ]);
  const picked = blocks.filter((b) => b !== null);
  const {
    items,
    total,
    page,
    pageSize,
    journeysUnavailable,
    closest = [],
  } = await projects.list(
    toProjectQuery(p, { blockIds: picked.map((b) => b.id), developerId: developer?.id }),
  );
  const pages = Math.max(1, Math.ceil(total / pageSize));

  const channels = alertChannels();
  // The filters alone: the alert does not keep the page, the order or the typed words.
  const alertQuery =
    listingsHref({ ...p, sort: 'relevance', page: 1, asked: undefined }).split('?')[1] ?? '';

  const t = await getT();
  const title = [
    t(p.mode === 'commercial' ? 'Commercial' : 'Residential'),
    p.offer ? t(OFFER_MODE_LABEL[p.offer]) : null,
    picked.length > 1
      ? t('{count} blocks', { count: picked.length })
      : localPlace(picked[0]?.name ?? null, t),
  ]
    .filter(Boolean)
    .join(', ');
  const sortHrefs = Object.fromEntries(
    ['relevance', 'newest', 'price_asc', 'price_desc', 'possession'].map((s) => [
      s,
      listingsHref(p, { sort: s === 'relevance' ? undefined : s }),
    ]),
  );
  // Switching side keeps what means the same on both; budgets, sizes and types do not.
  const modeHref = (mode: Mode) =>
    listingsHref({
      ...parseListingsParams({ mode }),
      q: p.q,
      stages: p.stages,
      blockSlugs: p.blockSlugs,
      developerSlug: p.developerSlug,
      sort: p.sort,
    });

  const filters = activeFilters(p, options).filter((f) => f.key !== 'q').length;
  // What was searched for, to keep in the visitor's recent searches. Browsing is not a search.
  const searched =
    page === 1 && (filters > 0 || p.q || p.asked)
      ? [
          t(p.mode === 'commercial' ? 'Commercial' : 'Residential'),
          ...activeFilters(p, options, 'sqft', (v) => localWords(formatInr(v), t), t)
            .filter((f) => f.key !== 'q')
            .map((f) => localWords(f.label, t)),
        ].join(' · ')
      : null;

  return (
    <>
      <BackHeader title={title} backHref="/" />
      {searched ? (
        <RememberSearch text={p.asked ?? p.q ?? null} summary={searched} query={alertQuery} />
      ) : null}
      <div className="mx-auto w-full max-w-[1280px] px-5 pt-lg pb-16 lg:px-8 lg:pt-6 lg:pb-24">
        <Breadcrumbs crumbs={[{ name: t('Home'), path: '/' }, { name: t('Listings') }]} />

        <div className="flex flex-col gap-lg lg:mt-lg lg:flex-row lg:items-center lg:justify-between lg:gap-12">
          <div>
            <h1 className="text-headline-lg text-on-surface">
              {t(
                p.mode === 'commercial'
                  ? 'Commercial projects in GIFT City'
                  : 'Residential projects in GIFT City',
              )}
            </h1>
            <div className="mt-xs flex items-center justify-between gap-md">
              <p className="text-body-md text-on-surface-variant" aria-live="polite">
                {total
                  ? t(total === 1 ? '{count} project' : '{count} projects', { count: total })
                  : null}
              </p>
              <div className="lg:hidden">
                <SortSelect value={p.sort} hrefs={sortHrefs} />
              </div>
            </div>
          </div>
          {/* A new key per search refills the box. */}
          <div className="lg:w-[30rem]">
            <ListingSearch
              key={p.asked ?? p.q ?? ''}
              initial={p.asked ?? p.q ?? ''}
              mode={p.mode}
            />
          </div>
        </div>

        <ModeTabs mode={p.mode} hrefFor={modeHref} className="mt-md lg:mt-xl" />

        <div className="flex items-center gap-sm py-lg lg:sticky lg:top-[68px] lg:z-20 lg:bg-surface">
          <FiltersButton
            params={p}
            options={options}
            destinations={destinations}
            total={total}
            count={filters}
          />
          <QuickFilters params={p} options={options} />
          <div className="ml-auto max-lg:hidden">
            <SortSelect value={p.sort} hrefs={sortHrefs} />
          </div>
        </div>

        {unused ? (
          <p className="mt-sm text-body-sm text-on-surface-variant">
            {t('Not used: {words}.', { words: unused })}
          </p>
        ) : null}
        <RateNote className="mt-sm" />
        <div className="mt-md empty:hidden">
          <ActiveFilters params={p} names={options} />
        </div>
        {/* Offered once something was asked for, or when there is nothing yet. */}
        {(channels.whatsapp || channels.email) &&
        (total === 0 || activeFilters(p, options).length > 0) ? (
          <AlertPrompt query={alertQuery} channels={channels} />
        ) : null}
        {p.commute ? (
          <p className="mt-sm text-label-md text-on-surface-variant">
            {t(
              journeysUnavailable
                ? 'Travel times are not available right now, so no time limit is applied.'
                : 'Travel times are by road, without traffic.',
            )}{' '}
            {t('Map data')}{' '}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline"
            >
              ©&nbsp;OpenStreetMap contributors
            </a>
            .
          </p>
        ) : null}

        {items.length === 0 && !closest.length ? (
          <EmptyState className="mt-lg" title={t('No projects listed yet')} />
        ) : (
          <>
            {items.length ? (
              <h2 className="sr-only">{t('Results')}</h2>
            ) : (
              <div className="mt-lg flex flex-wrap items-center justify-between gap-sm">
                <div>
                  <h2 className="text-headline-md text-on-surface">
                    {t('These come the closest')}
                  </h2>
                  {closest.some((c) => c.match?.some((m) => m.met !== true)) ? (
                    <p className="text-body-md text-on-surface-variant">
                      {t('Each says what differs.')}
                    </p>
                  ) : null}
                </div>
                <FinderButton />
              </div>
            )}
            <div className={cn(CARD_GRID, 'mt-md')}>
              {(items.length ? items : closest).map((project, i, all) => (
                <Fragment key={project.id}>
                  <ProjectCard
                    project={project}
                    mode={p.mode}
                    offer={p.offer}
                    priority={i === 0}
                    commuteNote={
                      p.commute && project.journey
                        ? commuteText(project.journey, p.commute.travelMode, p.commute.to.name, t)
                        : null
                    }
                  />
                  {/* Beside the results, never one of them: the order is the search's. */}
                  {i === Math.min(BEFORE_AD, all.length) - 1 ? (
                    <AdSlot place="search" className="col-span-full" />
                  ) : null}
                </Fragment>
              ))}
            </div>
          </>
        )}

        {/* Nothing matched: the fuller questions are the next step. */}
        {total === 0 && p.mode === 'commercial' ? <RequirementsLink className="mt-10" /> : null}

        {pages > 1 ? (
          <nav aria-label={t('Pagination')} className="mt-14 grid grid-cols-3 items-center">
            {page > 1 ? (
              <Link
                href={listingsHref(p, { page: String(page - 1) })}
                className={cn(buttonVariants({ variant: 'secondary' }), 'justify-self-start')}
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
                {t('Previous')}
              </Link>
            ) : (
              <span />
            )}
            <span className="text-center text-body-sm text-on-surface-variant">
              {t('Page {page} of {pages}', { page, pages })}
            </span>
            {page < pages ? (
              <Link
                href={listingsHref(p, { page: String(page + 1) })}
                className={cn(buttonVariants({ variant: 'secondary' }), 'justify-self-end')}
              >
                {t('Next')}
                <ChevronRight className="size-4" aria-hidden="true" />
              </Link>
            ) : (
              <span />
            )}
          </nav>
        ) : null}
      </div>
    </>
  );
}
