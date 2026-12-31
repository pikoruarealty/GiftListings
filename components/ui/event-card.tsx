import { CalendarDays, CalendarPlus, ExternalLink, MapPin } from 'lucide-react';
import { formatDate, formatDateRange } from '@/lib/format';
import type { GiftEvent } from '@/data/types';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';

const ACTION =
  'inline-flex min-h-[44px] items-center gap-xs text-label-lg text-primary hover:underline';

/** One event: when, what, where, and where we learned of it. */
export function EventCard({
  event,
  today,
  compact = false,
}: {
  event: GiftEvent;
  today: string;
  /** In a row on Home: no summary or source line. */
  compact?: boolean;
}) {
  const t = useT();
  const running = event.startsOn <= today;
  return (
    <article className="flex min-w-0 flex-col gap-xs rounded-lg border border-outline-variant bg-surface-container-lowest p-md">
      <p className="flex flex-wrap items-center gap-xs text-label-lg text-primary">
        <CalendarDays className="size-4" aria-hidden="true" />
        {localWords(formatDateRange(event.startsOn, event.endsOn), t)}
        {running ? (
          <span className="rounded-sm bg-positive-container px-sm py-[2px] text-label-md text-on-positive-container">
            {t('On now')}
          </span>
        ) : null}
      </p>
      <h3 className="text-title-lg text-on-surface">{event.title}</h3>
      {event.venue ? (
        <p className="flex items-start gap-xs text-body-md text-on-surface-variant">
          <MapPin className="mt-[3px] size-4 shrink-0" aria-hidden="true" />
          {event.venue}
        </p>
      ) : null}
      {compact ? null : (
        <>
          {event.organiser ? (
            <p className="text-body-sm text-on-surface-variant">
              {t('By {name}', { name: event.organiser })}
            </p>
          ) : null}
          {event.summary ? <p className="text-body-md text-on-surface">{event.summary}</p> : null}
          <p className="text-label-md text-on-surface-variant">
            {t('Source')}:{' '}
            {event.sourceUrl ? (
              <a
                href={event.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline"
              >
                {event.sourceName}
              </a>
            ) : (
              event.sourceName
            )}
            , {t('as of {date}', { date: localWords(formatDate(event.checkedOn), t) ?? '' })}
          </p>
        </>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-x-lg">
        {event.url ? (
          <a href={event.url} target="_blank" rel="noopener noreferrer" className={ACTION}>
            <ExternalLink className="size-4" aria-hidden="true" />
            {/* With no site of its own, the link is the news that announced it. */}
            {t(event.url === event.sourceUrl ? 'Read the news' : 'Event page')}
            <span className="sr-only">
              {' '}
              {event.title} ({t('opens in a new tab')})
            </span>
          </a>
        ) : null}
        {compact ? null : (
          <a href={`/api/calendar/${event.id}`} download className={ACTION}>
            <CalendarPlus className="size-4" aria-hidden="true" />
            {t('Add to calendar')}
            <span className="sr-only"> {event.title}</span>
          </a>
        )}
      </div>
    </article>
  );
}
