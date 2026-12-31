/** The month view and the "Add to calendar" file for events. */
import { addDays } from '@/lib/dates';

/** "2027-01" from a date or a month; null when it is neither. */
export function monthOf(value: string | null | undefined): string | null {
  const found = /^(\d{4})-(0[1-9]|1[0-2])(-\d{2})?$/.exec(value ?? '');
  return found ? `${found[1]}-${found[2]}` : null;
}

export function addMonths(month: string, count: number): string {
  const [y, m] = month.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(y, m - 1 + count, 1)).toISOString().slice(0, 7);
}

/** The month's days in weeks that start on Monday; null where a week runs outside it. */
export function monthWeeks(month: string): (string | null)[][] {
  const first = `${month}-01`;
  const lead = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7;
  const days: (string | null)[] = Array(lead).fill(null);
  for (let day = first; day.startsWith(month); day = addDays(day, 1)) days.push(day);
  while (days.length % 7) days.push(null);
  return Array.from({ length: days.length / 7 }, (_, i) => days.slice(i * 7, i * 7 + 7));
}

export const runsOn = (event: { startsOn: string; endsOn: string }, day: string): boolean =>
  event.startsOn <= day && day <= event.endsOn;

const escaped = (text: string): string =>
  text.replace(/\\/g, '\\\\').replace(/[;,]/g, '\\$&').replace(/\r?\n/g, '\\n');

const stamp = (date: string): string => date.replace(/-/g, '');

/** An all-day calendar entry (RFC 5545). Its end is the day after the last day. */
export function icsFile(
  event: {
    id: string;
    title: string;
    startsOn: string;
    endsOn: string;
    venue: string | null;
    url: string | null;
    checkedOn: string;
  },
  site: string,
): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//GiftCityDekho//Events//EN',
    'BEGIN:VEVENT',
    `UID:${event.id}@${site}`,
    `DTSTAMP:${stamp(event.checkedOn)}T000000Z`,
    `DTSTART;VALUE=DATE:${stamp(event.startsOn)}`,
    `DTEND;VALUE=DATE:${stamp(addDays(event.endsOn, 1))}`,
    `SUMMARY:${escaped(event.title)}`,
    ...(event.venue ? [`LOCATION:${escaped(event.venue)}`] : []),
    ...(event.url ? [`URL:${event.url}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return `${lines.join('\r\n')}\r\n`;
}
