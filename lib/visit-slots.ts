import { VISIT_HOURS } from '@/lib/config/visits';
import { formatClock, formatWeekdayDate } from '@/lib/format';

/** Bookable site visit times. GIFT City runs on India time, whatever the visitor's clock says. */

const IST_MS = (5 * 60 + 30) * 60_000;
const MINUTE = 60_000;
const DAY_MS = 24 * 60 * MINUTE;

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

/** The wall clock in India, read through the UTC getters. */
const inIndia = (time: number) => new Date(time + IST_MS);

const dayLabel = (date: string, today: Date) => {
  const ahead = Math.round(
    (Date.parse(date) - Date.parse(today.toISOString().slice(0, 10))) / DAY_MS,
  );
  return ahead === 0 ? 'Today' : ahead === 1 ? 'Tomorrow' : formatWeekdayDate(date);
};

const slotAt = (date: string, min: number): VisitSlot => {
  const time = `${two(Math.floor(min / 60))}:${two(min % 60)}`;
  return { time, label: formatClock(min), iso: `${date}T${time}:00+05:30` };
};

/** India dates from today to `daysAhead`, as a range the CRM can be asked about. */
export function visitDateRange(now: Date): { from: string; to: string } {
  const at = inIndia(now.getTime()).getTime();
  const date = (ahead: number) => new Date(at + ahead * DAY_MS).toISOString().slice(0, 10);
  return { from: date(0), to: date(VISIT_HOURS.daysAhead) };
}

/**
 * The CRM's times, grouped by India date. It has already applied its own hours, holidays and
 * notice period, so only times that have since passed are dropped.
 */
export function daysFromSlots(isos: string[], now: Date): VisitDay[] {
  const today = inIndia(now.getTime());
  const days = new Map<string, Map<string, VisitSlot>>();
  for (const iso of isos) {
    const at = Date.parse(iso);
    if (Number.isNaN(at) || at <= now.getTime()) continue;
    const local = inIndia(at);
    const date = local.toISOString().slice(0, 10);
    const slot = slotAt(date, local.getUTCHours() * 60 + local.getUTCMinutes());
    days.set(date, (days.get(date) ?? new Map()).set(slot.time, slot));
  }
  return [...days]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, slots]) => ({
      date,
      label: dayLabel(date, today),
      slots: [...slots.values()].sort((a, b) => a.time.localeCompare(b.time)),
    }));
}

/** What a visitor is offered: the CRM's times, or our own hours when it has none to give. */
export function offeredDays(now: Date, crmSlots?: string[] | null): VisitDay[] {
  const days = crmSlots ? daysFromSlots(crmSlots, now) : [];
  return days.length ? days : visitDays(now);
}

/** Days that still have a slot at least the notice period after `now`. */
export function visitDays(now: Date): VisitDay[] {
  const { openMin, closeMin, stepMin, noticeMin, daysAhead, closedWeekdays } = VISIT_HOURS;
  const earliest = now.getTime() + noticeMin * MINUTE;
  const india = inIndia(now.getTime());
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
      slots.push(slotAt(date, min));
    }
    if (!slots.length) continue;

    days.push({ date, label: dayLabel(date, india), slots });
  }
  return days;
}

/** "today at 11:00 am", for the visit button. */
export function earliestVisitText(now: Date, crmSlots?: string[] | null): string | null {
  const day = offeredDays(now, crmSlots)[0];
  if (!day) return null;
  const name =
    day.label === 'Today' || day.label === 'Tomorrow' ? day.label.toLowerCase() : day.label;
  return `${name} at ${day.slots[0].label}`;
}
