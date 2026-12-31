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
 * A month of events, Monday first. A day with something on is marked, and wide screens also name
 * it in the day's box. Picking any day lists that day's events below; picking it again lists all.
 */
export async function MonthCalendar({
  month,
  from,
  to,
  today,
  picked,
  events,
}: {
  month: string;
  /** The first and last months that can be opened. */
  from: string;
  to: string;
  today: string;
  /** The day whose events are listed, if one is picked. */
  picked: string | null;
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
                const chosen = day === picked;
                return (
                  <td
                    key={day}
                    className={cn(
                      'h-[48px] border border-outline-variant p-0 align-top lg:h-[104px]',
                      chosen &&
                        'bg-surface-container-low outline-2 -outline-offset-2 outline-primary',
                    )}
                  >
                    <Link
                      href={chosen ? `/events?month=${month}` : `/events?day=${day}`}
                      scroll={false}
                      aria-current={chosen ? 'date' : undefined}
                      className="flex size-full min-h-[48px] flex-col items-center justify-center hover:bg-surface-container-low lg:min-h-[104px] lg:items-stretch lg:justify-start lg:p-xs"
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'inline-flex size-[28px] items-center justify-center rounded-full text-body-md lg:self-start',
                          here.length && 'bg-primary text-on-primary',
                          !here.length && day === today && 'border border-primary text-primary',
                          !here.length && day < today && 'text-on-surface-variant',
                        )}
                      >
                        {Number(day.slice(8))}
                      </span>
                      <span className="sr-only">
                        {[
                          words(day, { day: 'numeric', month: 'long' }),
                          ...here.map((e) => e.title),
                        ].join(', ')}
                      </span>
                      {/* Phones have room for the mark only. */}
                      <span className="hidden lg:block" aria-hidden="true">
                        {here.slice(0, 2).map((e) => (
                          <span key={e.id} className="block truncate text-label-md text-on-surface">
                            {e.title}
                          </span>
                        ))}
                        {here.length > 2 ? (
                          <span className="block text-label-md text-on-surface-variant">
                            +{here.length - 2}
                          </span>
                        ) : null}
                      </span>
                    </Link>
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
