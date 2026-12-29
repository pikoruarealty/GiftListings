import type { Metadata } from 'next';
import { getInventoryRepository } from '@/data';
import { ProjectUnitsRow } from '@/components/inventory/project-units-row';
import { UnitFilters } from '@/components/inventory/unit-filters';
import { UnitsNote } from '@/components/inventory/units-note';
import { BackHeader } from '@/components/layout/back-header';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { EmptyState } from '@/components/ui/empty-state';
import { LinkButton } from '@/components/ui/button';
import { ModeTabs } from '@/components/ui/mode-tabs';
import type { InventoryRow, Mode } from '@/data/types';
import { getT } from '@/i18n/server';
import { formatInteger } from '@/lib/format';
import { inventoryHref, narrowing, parseInventoryParams } from '@/lib/inventory-params';
import type { RawParams } from '@/lib/listings-params';
import { pageMetadata } from '@/lib/seo/metadata';

type Props = { searchParams: Promise<RawParams> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = parseInventoryParams(await searchParams);
  return pageMetadata({
    title: 'Units in GIFT City, booked and not booked',
    description:
      'Homes, offices and shops in GIFT City projects, unit by unit as their developers filed with GujRERA.',
    path: '/units',
    noindex: inventoryHref(query) !== '/units',
    follow: true,
  });
}

const SUMMARY = {
  not_booked: '{count} units not booked in {projects} projects',
  booked: '{count} units booked in {projects} projects',
  all: '{count} units in {projects} projects',
} as const;

export default async function UnitsPage({ searchParams }: Props) {
  const query = parseInventoryParams(await searchParams);
  const repo = getInventoryRepository();
  const [rows, options, t] = await Promise.all([
    repo.search(query),
    repo.listOptions(query.mode),
    getT(),
  ]);
  // Old filings are listed apart, and left out of the total.
  const current = rows.filter((r) => !r.old);
  const old = rows.filter((r) => r.old);
  const total = current.reduce((sum, r) => sum + r.matching, 0);
  // Switching side keeps what means the same on both.
  const modeHref = (mode: Mode) => inventoryHref({ mode, status: query.status });

  const list = (items: InventoryRow[]) => (
    <ul className="border-t border-outline-variant">
      {items.map((row) => (
        <ProjectUnitsRow key={row.project.id} row={row} query={query} />
      ))}
    </ul>
  );

  return (
    <>
      <BackHeader title={t('Units')} backHref="/" />
      <div className="mx-auto w-full max-w-[1280px] px-5 pt-lg pb-16 lg:px-8 lg:pt-6 lg:pb-24">
        <Breadcrumbs crumbs={[{ name: t('Home'), path: '/' }, { name: t('Units') }]} />
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only lg:mt-lg">
          {t('Units in GIFT City')}
        </h1>
        <p className="max-w-[60ch] text-body-md text-on-surface-variant lg:mt-xs">
          {t('Find a unit by size and floor, then see it in its building.')}
        </p>

        <ModeTabs mode={query.mode} hrefFor={modeHref} className="mt-lg" />
        <div className="mt-lg">
          <UnitFilters query={query} options={options} />
        </div>

        {rows.length ? (
          <>
            {current.length ? (
              <section aria-labelledby="matching" className="mt-2xl">
                <h2 id="matching" className="mb-lg text-headline-md text-on-surface">
                  {t(SUMMARY[query.status], {
                    count: formatInteger(total),
                    projects: current.length,
                  })}
                </h2>
                {list(current)}
              </section>
            ) : null}
            {old.length ? (
              <section aria-labelledby="older" className="mt-2xl">
                <h2 id="older" className="text-headline-md text-on-surface">
                  {t('Older filings')}
                </h2>
                <p className="mt-xs mb-lg max-w-[60ch] text-body-sm text-on-surface-variant">
                  {t('Filed over a year ago: bookings may have changed. Not counted above.')}
                </p>
                {list(old)}
              </section>
            ) : null}
          </>
        ) : (
          <div className="mt-2xl">
            <EmptyState
              title={t(narrowing(query) ? 'No unit matches these filters' : 'No unit lists yet')}
              description={t(
                narrowing(query)
                  ? 'Try a wider size or floor range.'
                  : 'Unit lists appear as projects with a GujRERA filing are published.',
              )}
              action={
                <LinkButton href={narrowing(query) ? modeHref(query.mode) : '/listings'}>
                  {t(narrowing(query) ? 'Clear filters' : 'All projects')}
                </LinkButton>
              }
            />
          </div>
        )}

        <div className="mt-2xl">
          <UnitsNote />
        </div>
      </div>
    </>
  );
}
