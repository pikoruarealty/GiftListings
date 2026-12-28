import type { Metadata } from 'next';
import { getEventRepository } from '@/data';
import { BackHeader } from '@/components/layout/back-header';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { JsonLd } from '@/components/seo/json-ld';
import { EmptyState } from '@/components/ui/empty-state';
import { EventCard } from '@/components/ui/event-card';
import { todayInIndia } from '@/lib/dates';
import { eventsJsonLd } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';
import { getT } from '@/i18n/server';

export const generateMetadata = (): Promise<Metadata> =>
  pageMetadata({
    title: 'Events and conferences in GIFT City',
    description: 'Ongoing and upcoming events and conferences in GIFT City, Gandhinagar.',
    path: '/events',
  });

export default async function EventsPage() {
  const today = todayInIndia();
  const [events, t] = await Promise.all([getEventRepository().listUpcoming(today), getT()]);
  return (
    <>
      <BackHeader title={t('Events')} backHref="/menu" />
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-lg px-5 pt-lg pb-16 *:max-w-[896px] lg:px-8 lg:pt-6 lg:pb-24">
        <Breadcrumbs crumbs={[{ name: t('Home'), path: '/' }, { name: t('Events') }]} />
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only">
          {t('Events in GIFT City')}
        </h1>
        {events.length ? (
          <>
            <p className="text-body-md text-on-surface-variant">
              {t('Dates and venues can change: check the event’s own page before you go.')}
            </p>
            {events.map((event) => (
              <EventCard key={event.id} event={event} today={today} />
            ))}
            <JsonLd data={eventsJsonLd(events)} />
          </>
        ) : (
          <EmptyState
            title={t('No upcoming events listed')}
            description={t('We add events here as their dates are announced.')}
          />
        )}
      </div>
    </>
  );
}
