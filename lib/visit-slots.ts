import { VISIT_HOURS } from '@/lib/config/visits';
import { formatClock, formatWeekdayDate } from '@/lib/format';

/** Bookable site visit times. GIFT City runs on India time, whatever the visitor's clock says. */

const IST_MS = (5 * 60 + 30) * 60_000;
const MINUTE = 60_000;

export interface VisitSlot {
  /** "14:30" */
  time: string;
  /** "2:30 pm" */
  label: string;
  /** "2026-12-22T14:30:00+05:30" */
  iso: string;
}

export interface VisitDay {
  /** "2026-12-22" */
  date: string;
  /** "Today", "Tomorrow" or "Thu, 24 Dec". */
  label: string;
  slots: VisitSlot[];
}

const two = (n: number) => String(n).padStart(2, '0');

/** Days that still have a slot at least the notice period after `now`. */
export function visitDays(now: Date): VisitDay[] {
  const { openMin, closeMin, stepMin, noticeMin, daysAhead, closedWeekdays } = VISIT_HOURS;
  const earliest = now.getTime() + noticeMin * MINUTE;
  // The wall clock in India, read through the UTC getters.
  const india = new Date(now.getTime() + IST_MS);
  const days: VisitDay[] = [];

  for (let ahead = 0; ahead <= daysAhead; ahead++) {
    const midnight = Date.UTC(
      india.getUTCFullYear(),
      india.getUTCMonth(),
      india.getUTCDate() + ahead,
    );
    const day = new Date(midnight);
    if (closedWeekdays.includes(day.getUTCDay())) continue;
    const date = day.toISOString().slice(0, 10);

    const slots: VisitSlot[] = [];
    for (let min = openMin; min <= closeMin; min += stepMin) {
      if (midnight + min * MINUTE - IST_MS < earliest) continue;
      const time = `${two(Math.floor(min / 60))}:${two(min % 60)}`;
      slots.push({ time, label: formatClock(min), iso: `${date}T${time}:00+05:30` });
    }
    if (!slots.length) continue;

    const label = ahead === 0 ? 'Today' : ahead === 1 ? 'Tomorrow' : formatWeekdayDate(date);
    days.push({ date, label, slots });
  }
  return days;
}

/** "today at 11:00 am", for the visit button. */
export function earliestVisitText(now: Date): string | null {
  const day = visitDays(now)[0];
  if (!day) return null;
  const name =
    day.label === 'Today' || day.label === 'Tomorrow' ? day.label.toLowerCase() : day.label;
  return `${name} at ${day.slots[0].label}`;
}
