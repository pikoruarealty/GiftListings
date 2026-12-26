import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { AlertControls } from '@/components/alerts/alert-controls';
import { BackHeader } from '@/components/layout/back-header';
import { ListingCard } from '@/components/listings/listing-card';
import { readAlert } from '@/data/alerts/page';
import { activeFilters } from '@/lib/active-filters';
import { getT } from '@/i18n/server';

/** A private page, reached only by the link sent to the person who set the alert. */
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())('Your alert'), robots: { index: false, follow: false } };
}

export default async function AlertPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const alert = await readAlert(id);
  if (!alert) notFound();
  const t = await getT();
  const { params: search, projects, names } = alert.search;
  const filters = activeFilters(search, names, 'sqft', undefined, t);

  return (
    <>
      <BackHeader title={t('Your alert')} backHref="/" />
      <div className="mx-auto w-full max-w-[1280px] px-lg py-md lg:px-8 lg:py-6">
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only">
          {t('Your alert')}
        </h1>
        <p className="mt-sm text-body-md text-on-surface">
          {t(search.mode === 'residential' ? 'Homes' : 'Offices and shops')}
          {filters.length ? `: ${filters.map((f) => f.label).join(', ')}` : ''}
        </p>

        <AlertControls
          id={id}
          waiting={alert.waiting}
          confirmed={alert.confirmed}
          stopped={alert.stopped}
        />

        <h2 className="mt-xl text-title-lg text-on-surface">
          {t(projects.length === 1 ? '{count} project matches now' : '{count} projects match now', {
            count: projects.length,
          })}
        </h2>
        {projects.length ? (
          <div className="mt-md grid gap-md md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {projects.map((project) => (
              <ListingCard
                key={project.id}
                project={project}
                mode={search.mode}
                offer={search.offer}
              />
            ))}
          </div>
        ) : (
          <p className="mt-sm text-body-md text-on-surface-variant">
            {t('Nothing matches yet. We will write when something does.')}
          </p>
        )}
      </div>
    </>
  );
}
