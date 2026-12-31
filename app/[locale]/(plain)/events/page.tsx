import type { Metadata } from 'next';
import { getEventRepository } from '@/data';
import { BackHeader } from '@/components/layout/back-header';
import { MonthCalendar } from '@/components/news/month-calendar';
import { NewsTabs } from '@/components/news/news-tabs';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { JsonLd } from '@/components/seo/json-ld';
import { EmptyState } from '@/components/ui/empty-state';
import { EventCard } from '@/components/ui/event-card';
import { todayInIndia } from '@/lib/dates';
import { monthOf } from '@/lib/news/calendar';
import { eventsJsonLd } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';
import { getT } from '@/i18n/server';

export const generateMetadata = (): Promise<Metadata> =>
  pageMetadata({
    title: 'Events and conferences in GIFT City',
    description: 'Ongoing and upcoming events and conferences in GIFT City, Gandhinagar.',
    path: '/events',
  });

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const today = todayInIndia();
  const [events, t, query] = await Promise.all([
    getEventRepository().listUpcoming(today),
    getT(),
    searchParams,
  ]);
  // From this month to the last one with something in it.
  const from = monthOf(today)!;
  const to =
    events
      .map((e) => monthOf(e.endsOn)!)
      .sort()
      .at(-1) ?? from;
  const asked = monthOf(query.month);
  // Without one asked for, the month of the next event, so the calendar is not opened empty.
  const next = events[0] ? monthOf(events[0].startsOn)! : from;
  const month = asked && asked >= from && asked <= to ? asked : next > from ? next : from;
  return (
    <>
      <BackHeader title={t('Events')} backHref="/menu" />
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-lg px-5 pt-lg pb-16 *:max-w-[896px] lg:px-8 lg:pt-6 lg:pb-24">
        <Breadcrumbs crumbs={[{ name: t('Home'), path: '/' }, { name: t('Events') }]} />
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only">
          {t('Events in GIFT City')}
        </h1>
        <NewsTabs current="/events" />
        {events.length ? (
          <>
            <p className="text-body-md text-on-surface-variant">
              {t('Dates and venues can change: check the event’s own page before you go.')}
            </p>
            <MonthCalendar month={month} from={from} to={to} today={today} events={events} />
            {events.map((event) => (
              <div key={event.id} id={`event-${event.id}`} className="scroll-mt-20">
                <EventCard event={event} today={today} />
              </div>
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
