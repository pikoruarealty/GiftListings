/** Calendar days as "2026-12-26", on India time: GIFT City's day, whatever the server's clock says. */
const DAY_MS = 86_400_000;

export const todayInIndia = (now: Date = new Date()): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);

/** The date so many days on. */
export const addDays = (date: string, days: number): string =>
  new Date(Date.parse(date.slice(0, 10)) + days * DAY_MS).toISOString().slice(0, 10);

/** Whole days from one date to another; negative when `to` is earlier. */
export const daysBetween = (from: string, to: string): number =>
  Math.round((Date.parse(to.slice(0, 10)) - Date.parse(from.slice(0, 10))) / DAY_MS);

/** A government rate a person typed is due a re-check against its source after this long. */
export const RECHECK_DAYS = 183;

export const recheckDue = (checkedOn: string, today: string, days = RECHECK_DAYS): boolean =>
  daysBetween(checkedOn, today) > days;
