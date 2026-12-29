/**
 * The insights page's rules (user, 2026-12-29): shortlists by rules anyone can read, each project
 * with its reason. Nothing is ranked by return and nothing is forecast.
 */
import type { InventoryRow } from '@/data/types';
import { daysBetween } from '@/lib/dates';

/** A project with fewer units on a side is not shortlisted: a share of three says little. */
export const MIN_UNITS = 5;
export const MOSTLY_BOOKED = 0.75;
export const WIDE_CHOICE = 0.5;

/** A figure a person typed, or a rate, is due a re-check after this long. */
export const RECHECK_DAYS = 183;

export const SHORTLISTS = [
  {
    key: 'ready',
    title: 'Ready to move, with units not booked',
    rule: 'The building is ready and at least one unit is not booked.',
    fits: (r: InventoryRow) => r.project.stage === 'ready_to_move' && r.notBooked > 0,
  },
  {
    key: 'mostly_booked',
    title: 'Mostly booked',
    rule: 'Three quarters or more of the units are booked.',
    fits: (r: InventoryRow) => r.booked / r.total >= MOSTLY_BOOKED,
  },
  {
    key: 'wide_choice',
    title: 'Still being built, wide choice',
    rule: 'Under construction, with half or more of the units not booked.',
    fits: (r: InventoryRow) =>
      (r.project.stage === 'under_construction' || r.project.stage === 'new_launch') &&
      r.notBooked / r.total >= WIDE_CHOICE,
  },
] as const;

export type ShortlistKey = (typeof SHORTLISTS)[number]['key'];

export interface Shortlist {
  key: ShortlistKey;
  title: string;
  rule: string;
  rows: InventoryRow[];
}

const byName = (a: InventoryRow, b: InventoryRow) => a.project.name.localeCompare(b.project.name);

/** By name, never by figure. Old filings are left out, and so is a list nothing fits. */
export function shortlistsOf(rows: InventoryRow[]): Shortlist[] {
  const current = rows.filter((r) => !r.old && r.total >= MIN_UNITS).sort(byName);
  return SHORTLISTS.flatMap(({ key, title, rule, fits }) => {
    const found = current.filter(fits);
    return found.length ? [{ key, title, rule, rows: found }] : [];
  });
}

export const recheckDue = (checkedOn: string, today: string, days = RECHECK_DAYS): boolean =>
  daysBetween(checkedOn, today) > days;
