import { CalendarDays, ExternalLink, MapPin } from 'lucide-react';
import { formatDate, formatDateRange } from '@/lib/format';
import type { GiftEvent } from '@/data/types';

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
  const running = event.startsOn <= today;
  return (
    <article className="flex min-w-0 flex-col gap-xs rounded-lg border border-outline-variant bg-surface-container-lowest p-md">
      <p className="flex flex-wrap items-center gap-xs text-label-lg text-primary">
        <CalendarDays className="size-4" aria-hidden="true" />
        {formatDateRange(event.startsOn, event.endsOn)}
        {running ? (
          <span className="rounded-sm bg-positive-container px-sm py-[2px] text-label-md text-on-positive-container">
            On now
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
            <p className="text-body-sm text-on-surface-variant">By {event.organiser}</p>
          ) : null}
          {event.summary ? <p className="text-body-md text-on-surface">{event.summary}</p> : null}
          <p className="text-label-md text-on-surface-variant">
            From{' '}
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
            , as of {formatDate(event.checkedOn)}
          </p>
        </>
      )}
      {event.url ? (
        <a
          href={event.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-auto inline-flex min-h-[44px] items-center gap-xs self-start text-label-lg text-primary hover:underline"
        >
          <ExternalLink className="size-4" aria-hidden="true" />
          Event page<span className="sr-only"> of {event.title} (opens in a new tab)</span>
        </a>
      ) : null}
    </article>
  );
}
