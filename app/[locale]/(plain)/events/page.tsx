import type { Metadata } from 'next';
import { AdSlot } from '@/components/ads/ad-slot';
import { List } from 'lucide-react';
import { getEventRepository } from '@/data';
import { BackHeader } from '@/components/layout/back-header';
import { MonthCalendar } from '@/components/news/month-calendar';
import { NewsTabs } from '@/components/news/news-tabs';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { JsonLd } from '@/components/seo/json-ld';
import { EmptyState } from '@/components/ui/empty-state';
import { EventCard } from '@/components/ui/event-card';
import { todayInIndia } from '@/lib/dates';
import { formatDate } from '@/lib/format';
import { monthOf, runsOn } from '@/lib/news/calendar';
import { eventsJsonLd } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';
import { Link } from '@/i18n/navigation';
import { getT } from '@/i18n/server';
import { localWords } from '@/i18n/words';

/** A real day written "2027-01-12". */
const isDay = (value: string | undefined): boolean =>
  !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));

export const generateMetadata = (): Promise<Metadata> =>
  pageMetadata({
    title: 'Events and conferences in GIFT City',
    description: 'Ongoing and upcoming events and conferences in GIFT City, Gandhinagar.',
    path: '/events',
  });

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; day?: string }>;
}) {
  const today = todayInIndia();
  const from = monthOf(today)!;
  // From the first of this month, so a day already past still shows what was on.
  const [events, t, query] = await Promise.all([
    getEventRepository().listUpcoming(`${from}-01`),
    getT(),
    searchParams,
  ]);
  const upcoming = events.filter((e) => e.endsOn >= today);
  // The calendar runs from this month to the last one with something in it.
  const to =
    events
      .map((e) => monthOf(e.endsOn)!)
      .sort()
      .at(-1) ?? from;
  const open = (m: string | null) => !!m && m >= from && m <= to;
  const day = isDay(query.day) && open(monthOf(query.day)) ? query.day! : null;
  const asked = day ? monthOf(day) : monthOf(query.month);
  // Without one asked for, the month of the next event, so the calendar is not opened empty.
  const next = upcoming[0] ? monthOf(upcoming[0].startsOn)! : from;
  const month = open(asked) ? asked! : next > from ? next : from;
  const listed = day ? events.filter((e) => runsOn(e, day)) : upcoming;
  return (
    <>
      <BackHeader title={t('Events')} backHref="/menu" />
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-lg px-5 pt-lg pb-16 *:max-w-[896px] lg:px-8 lg:pt-6 lg:pb-24">
        <Breadcrumbs crumbs={[{ name: t('Home'), path: '/' }, { name: t('Events') }]} />
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only">
          {t('Events in GIFT City')}
        </h1>
        <NewsTabs current="/events" />
        {upcoming.length || listed.length ? (
          <>
            <p className="text-body-md text-on-surface-variant">
              {t('Dates and venues can change: check the event’s own page before you go.')}
            </p>
            <MonthCalendar
              month={month}
              from={from}
              to={to}
              today={today}
              picked={day}
              events={events}
            />
            {day ? (
              <div className="flex flex-wrap items-center justify-between gap-x-lg">
                <h2 className="text-headline-md text-on-surface">
                  {localWords(formatDate(day), t)}
                </h2>
                <Link
                  href={`/events?month=${month}`}
                  scroll={false}
                  className="inline-flex min-h-[44px] items-center gap-xs text-label-lg text-primary hover:underline"
                >
                  <List className="size-4" aria-hidden="true" />
                  {t('Show all upcoming events')}
                </Link>
              </div>
            ) : null}
            {listed.length ? (
              listed.map((event) => <EventCard key={event.id} event={event} today={today} />)
            ) : (
              <p className="text-body-md text-on-surface-variant">{t('No events on this day')}</p>
            )}
            <AdSlot place="news" />
            <JsonLd data={eventsJsonLd(upcoming)} />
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
