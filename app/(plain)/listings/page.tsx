import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  getBlockRepository,
  getCommuteService,
  getDeveloperRepository,
  getProjectRepository,
} from '@/data';
import { ModeChips } from '@/components/blocks/mode-chips';
import { BackHeader } from '@/components/layout/back-header';
import { ActiveFilters } from '@/components/listings/active-filters';
import { CurrencySelect } from '@/components/ui/currency-select';
import { RateNote } from '@/components/ui/money';
import { FiltersButton } from '@/components/listings/filters-button';
import { ListingCard } from '@/components/listings/listing-card';
import { SortSelect } from '@/components/listings/sort-select';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { EmptyState } from '@/components/ui/empty-state';
import { LinkButton } from '@/components/ui/button';
import { commuteText } from '@/lib/commute-labels';
import { pluralise } from '@/lib/format';
import {
  listingsHref,
  parseListingsParams,
  toProjectQuery,
  type RawParams,
} from '@/lib/listings-params';
import { OFFER_MODE_LABEL } from '@/lib/rules';
import { pageMetadata } from '@/lib/seo/metadata';
import type { Mode } from '@/data';

type Props = { searchParams: Promise<RawParams> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const p = parseListingsParams(await searchParams);
  const noun = p.mode === 'commercial' ? 'commercial' : 'residential';
  // Filtered views are not separate pages for search engines: one canonical, filtered ones noindex.
  const filtered = listingsHref(p) !== '/listings';
  return pageMetadata({
    title: `${noun === 'commercial' ? 'Commercial' : 'Residential'} projects in GIFT City`,
    description: `Browse ${noun} projects across GIFT City, Gandhinagar.`,
    path: '/listings',
    noindex: filtered,
    follow: true,
  });
}

export default async function ListingsPage({ searchParams }: Props) {
  const p = parseListingsParams(await searchParams);
  const projects = getProjectRepository();
  const [options, destinations, blocks, developer] = await Promise.all([
    projects.listFilterOptions(p.mode),
    getCommuteService().listDestinations(),
    Promise.all(p.blockSlugs.map((slug) => getBlockRepository().getBySlug(slug, p.mode))),
    p.developerSlug ? getDeveloperRepository().getBySlug(p.developerSlug) : null,
  ]);
  const picked = blocks.filter((b) => b !== null);
  const { items, total, page, pageSize, journeysUnavailable } = await projects.list(
    toProjectQuery(p, { blockIds: picked.map((b) => b.id), developerId: developer?.id }),
  );
  const pages = Math.max(1, Math.ceil(total / pageSize));

  const title = [
    p.mode === 'commercial' ? 'Commercial' : 'Residential',
    p.offer ? OFFER_MODE_LABEL[p.offer] : null,
    picked.length > 1 ? `${picked.length} blocks` : picked[0]?.name,
  ]
    .filter(Boolean)
    .join(' · ');
  const sortHrefs = Object.fromEntries(
    ['relevance', 'newest', 'price_asc', 'price_desc', 'possession'].map((s) => [
      s,
      listingsHref(p, { sort: s === 'relevance' ? undefined : s }),
    ]),
  );
  const clear = p.mode === 'commercial' ? '/listings?mode=commercial' : '/listings';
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

  return (
    <>
      <BackHeader title={title} backHref="/" />
      <div className="mx-auto w-full max-w-[1280px] px-lg py-md lg:px-8 lg:py-6">
        <Breadcrumbs crumbs={[{ name: 'Home', path: '/' }, { name: 'Listings' }]} />
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only lg:mt-md">
          {p.mode === 'commercial' ? 'Commercial' : 'Residential'} projects in GIFT City
        </h1>

        <div className="lg:mt-md">
          <ModeChips mode={p.mode} hrefFor={modeHref} />
        </div>

        {/* One toolbar: how many, then the two ways to change the list. */}
        <div className="mt-sm flex flex-wrap items-center justify-between gap-sm border-b border-outline-variant pb-sm">
          <p className="text-title-sm text-on-surface" aria-live="polite">
            {pluralise(total, 'project')}
          </p>
          <div className="flex flex-wrap items-center gap-sm">
            <CurrencySelect />
            <FiltersButton params={p} options={options} destinations={destinations} total={total} />
            <SortSelect value={p.sort} hrefs={sortHrefs} />
          </div>
        </div>
        <RateNote className="mt-sm" />
        <div className="mt-sm empty:hidden">
          <ActiveFilters params={p} names={options} />
        </div>
        {p.commute ? (
          <p className="mt-sm text-label-md text-on-surface-variant">
            {journeysUnavailable
              ? 'Travel times are not available right now, so no time limit is applied.'
              : 'Travel times are by road, without traffic.'}{' '}
            Map data{' '}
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

        {items.length === 0 ? (
          <EmptyState
            className="mt-lg"
            title="No projects match"
            description="Try removing a filter or searching for something broader."
            action={
              <LinkButton href={clear} variant="secondary">
                <X className="size-4" aria-hidden="true" />
                Clear filters
              </LinkButton>
            }
          />
        ) : (
          <div className="mt-md grid gap-md md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <h2 className="sr-only">Results</h2>
            {items.map((project, i) => (
              <ListingCard
                key={project.id}
                project={project}
                mode={p.mode}
                offer={p.offer}
                priority={i === 0}
                commuteNote={
                  p.commute && project.journey
                    ? commuteText(project.journey, p.commute.travelMode, p.commute.to.name)
                    : null
                }
              />
            ))}
          </div>
        )}

        {pages > 1 ? (
          <nav aria-label="Pagination" className="mt-lg flex items-center justify-between">
            {page > 1 ? (
              <Link
                href={listingsHref(p, { page: String(page - 1) })}
                className="inline-flex min-h-[44px] items-center gap-xs text-label-lg text-primary"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
                Previous
              </Link>
            ) : (
              <span />
            )}
            <span className="text-label-md text-on-surface-variant">
              Page {page} of {pages}
            </span>
            {page < pages ? (
              <Link
                href={listingsHref(p, { page: String(page + 1) })}
                className="inline-flex min-h-[44px] items-center gap-xs text-label-lg text-primary"
              >
                Next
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
