/**
 * When to look at GujRERA again for a registration. A developer files one return a quarter, for a
 * calendar quarter, and it carries the units and the construction progress together. It is due on
 * the 7th of the next month: of 131 returns for quarters ending 2025 and 2026, 126 were in by then
 * and 128 by the 10th (read from GujRERA, 2026-12-29).
 */
import { addDays, daysBetween } from '@/lib/dates';
import { OLD_FILING_DAYS } from '@/lib/inventory';

/** Days after a quarter ends before the first look for its return. */
export const FIRST_LOOK_DAYS = 10;
/** A return not in yet is looked for this often. */
export const RETRY_DAYS = 2;
/** After this long it is looked for weekly. */
export const LONG_WAIT_DAYS = 60;
export const LONG_WAIT_RETRY_DAYS = 7;
/** A return can be revised for 15 days after it is sent: one more look once that has passed. */
export const CORRECTION_DAYS = 20;

const QUARTER_ENDS = ['03-31', '06-30', '09-30', '12-31'];

/** The quarter whose return should be in by now, and when the next one is first looked for. */
export function cycleOf(today: string) {
  const year = Number(today.slice(0, 4));
  const ends = [year - 1, year, year + 1].flatMap((y) => QUARTER_ENDS.map((end) => `${y}-${end}`));
  const at = ends.findLastIndex((end) => addDays(end, FIRST_LOOK_DAYS) <= today);
  return {
    quarterEnd: ends[at]!,
    opensOn: addDays(ends[at]!, FIRST_LOOK_DAYS),
    nextOpensOn: addDays(ends[at + 1]!, FIRST_LOOK_DAYS),
  };
}

export interface LastRead {
  /** GujRERA's name of the return: "Q-7", or "Q-E" for the last one of a finished project. */
  quarter: string | null;
  filedOn: string;
  periodEndsOn: string | null;
  checkedOn: string;
  /** Nothing held back or missing from it. */
  complete: boolean;
}

/**
 * Whether a newer return is expected. `final`: the developer has filed the last one. `stopped`:
 * nothing for over a year, as when GujRERA marks a developer in default.
 */
export function filingState(read: LastRead, today: string): 'final' | 'stopped' | 'in' | 'awaited' {
  if (read.quarter === 'Q-E') return 'final';
  const { quarterEnd } = cycleOf(today);
  if (read.periodEndsOn && read.periodEndsOn >= quarterEnd) return 'in';
  return daysBetween(read.filedOn, today) > OLD_FILING_DAYS ? 'stopped' : 'awaited';
}

/** The day the next look is due; today or earlier means now. */
export function nextLookOn(read: LastRead | null, today: string): string {
  if (!read) return today;
  const { opensOn, nextOpensOn } = cycleOf(today);
  const state = filingState(read, today);
  // Finished or gone silent: still a look each quarter, in case something is filed after all.
  const quarterly = state === 'final' || state === 'stopped';
  if (quarterly && read.checkedOn < opensOn) return opensOn;
  if (quarterly || (state === 'in' && read.complete)) {
    const correction = addDays(read.filedOn, CORRECTION_DAYS);
    return read.checkedOn < correction && correction < nextOpensOn ? correction : nextOpensOn;
  }
  if (read.checkedOn < opensOn) return opensOn;
  const waited = daysBetween(opensOn, read.checkedOn);
  return addDays(read.checkedOn, waited < LONG_WAIT_DAYS ? RETRY_DAYS : LONG_WAIT_RETRY_DAYS);
}
