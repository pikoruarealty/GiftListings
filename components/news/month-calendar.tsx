import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getLocale } from 'next-intl/server';
import type { GiftEvent } from '@/data/types';
import { Link } from '@/i18n/navigation';
import { getT } from '@/i18n/server';
import { addDays } from '@/lib/dates';
import { addMonths, monthWeeks, runsOn } from '@/lib/news/calendar';
import { cn } from '@/lib/utils';

const ARROW =
  'inline-flex size-[44px] items-center justify-center rounded-md text-on-surface hover:bg-surface-container-low';

/**
 * A month of events, Monday first. A day with something on is marked and leads to it in the list
 * below; wide screens also name it in the day's box.
 */
export async function MonthCalendar({
  month,
  from,
  to,
  today,
  events,
}: {
  month: string;
  /** The first and last months that can be opened. */
  from: string;
  to: string;
  today: string;
  events: GiftEvent[];
}) {
  const [locale, t] = await Promise.all([getLocale(), getT()]);
  const words = (date: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(`${locale}-IN-u-nu-latn`, { ...options, timeZone: 'UTC' }).format(
      new Date(`${date}T00:00:00Z`),
    );
  const title = words(`${month}-01`, { month: 'long', year: 'numeric' });
  // Any Monday, for the seven day names.
  const names = Array.from({ length: 7 }, (_, i) => addDays('2026-12-28', i));

  const arrow = (to_: string | null, label: string, icon: React.ReactNode) =>
    to_ ? (
      <Link href={`/events?month=${to_}`} scroll={false} aria-label={label} className={ARROW}>
        {icon}
      </Link>
    ) : (
      <span className={cn(ARROW, 'opacity-30 hover:bg-transparent')} aria-hidden="true">
        {icon}
      </span>
    );

  return (
    <section aria-label={title} className="flex flex-col gap-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-headline-md text-on-surface">{title}</h2>
        <div className="flex">
          {arrow(
            month > from ? addMonths(month, -1) : null,
            t('Month before'),
            <ChevronLeft className="size-5" aria-hidden="true" />,
          )}
          {arrow(
            month < to ? addMonths(month, 1) : null,
            t('Month after'),
            <ChevronRight className="size-5" aria-hidden="true" />,
          )}
        </div>
      </div>
      <table className="w-full table-fixed border-collapse">
        <thead>
          <tr>
            {names.map((day) => (
              <th
                key={day}
                scope="col"
                className="py-xs text-label-md font-medium text-on-surface-variant"
              >
                <span aria-hidden="true">{words(day, { weekday: 'short' })}</span>
                <span className="sr-only">{words(day, { weekday: 'long' })}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {monthWeeks(month).map((week, i) => (
            <tr key={i}>
              {week.map((day, j) => {
                if (!day) return <td key={j} className="border border-outline-variant" />;
                const here = events.filter((e) => runsOn(e, day));
                const number = (
                  <span
                    className={cn(
                      'inline-flex size-[28px] items-center justify-center rounded-full text-body-md',
                      here.length && 'bg-primary text-on-primary',
                      !here.length && day === today && 'border border-primary text-primary',
                      !here.length && day < today && 'text-on-surface-variant',
                    )}
                  >
                    {Number(day.slice(8))}
                  </span>
                );
                return (
                  <td
                    key={day}
                    className="h-[48px] border border-outline-variant p-0 text-center align-top lg:h-[104px] lg:text-left"
                  >
                    {here.length ? (
                      <>
                        {/* Phones have room for the mark only: it leads to the list. */}
                        <a
                          href={`#event-${here[0]!.id}`}
                          className="flex min-h-[48px] items-center justify-center lg:min-h-0 lg:justify-start lg:p-xs"
                        >
                          {number}
                          <span className="sr-only">{here.map((e) => e.title).join(', ')}</span>
                        </a>
                        <ul className="hidden px-xs pb-xs lg:block" aria-hidden="true">
                          {here.slice(0, 2).map((e) => (
                            <li key={e.id} className="truncate text-label-md text-on-surface">
                              {e.title}
                            </li>
                          ))}
                          {here.length > 2 ? (
                            <li className="text-label-md text-on-surface-variant">
                              +{here.length - 2}
                            </li>
                          ) : null}
                        </ul>
                      </>
                    ) : (
                      <span className="flex min-h-[48px] items-center justify-center lg:min-h-0 lg:justify-start lg:p-xs">
                        {number}
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
