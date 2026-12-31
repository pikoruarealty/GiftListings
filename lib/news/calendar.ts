/** The month view of events. */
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
