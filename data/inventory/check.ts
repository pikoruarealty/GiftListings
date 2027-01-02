/**
 * Keeps each registration's units as GujRERA's newest filing has them. A new filing is used by
 * itself (user, 2026-12-29); one that looks wrong is held, and the last good one stays, until a
 * person accepts it in the admin.
 */
import { addDays, daysBetween, todayInIndia } from '@/lib/dates';
import { CORRECTION_DAYS } from '@/lib/rera/filing-schedule';
import { createGujreraAdapter } from '@/lib/rera/gujrera';
import {
  createInventorySource,
  doubtsAbout,
  rowsOf,
  unitsOf,
  type InventorySource,
} from '@/lib/rera/inventory';
import { salesOf, SALES_VERSION } from '@/lib/rera/sales';
import * as store from '../db/inventory';

/**
 * A filing can be corrected under the same number, so it is read afresh once its time for revision
 * has passed, and again when a finished project is looked at a quarter later.
 */
const REREAD_DAYS = 80;

export interface InventoryDeps {
  source: InventorySource;
  projectIdOf(registrationNo: string, known: string | null): Promise<string>;
}

export function inventoryDeps(): InventoryDeps {
  const adapter = createGujreraAdapter();
  return {
    source: createInventorySource(),
    projectIdOf: (number, known) => adapter.projectIdOf!(number, known),
  };
}

/** GujRERA's own id of a project, from the address of its page ("…pp?id=ODAyMw=="). */
export function idFromPageUrl(url: string | null): string | null {
  const found = /[?&]id=([A-Za-z0-9+/=%]+)/.exec(url ?? '');
  if (!found) return null;
  const id = Buffer.from(decodeURIComponent(found[1]!), 'base64').toString();
  return /^\d{1,12}$/.test(id) ? id : null;
}

/** `unfiled`: a new registration that has sent no return yet, looked at again the next day. */
export type Outcome = 'unchanged' | 'updated' | 'held' | 'unfiled';

export async function checkRegistration(
  row: store.InventoryRegistration,
  deps: InventoryDeps,
  { accept = false, now = new Date() } = {},
): Promise<Outcome> {
  const { registrationNo } = row;
  const last = await store.unitReading(registrationNo);
  const externalId = await deps.projectIdOf(
    registrationNo,
    last?.externalId ?? row.externalId ?? idFromPageUrl(row.sourceUrl),
  );
  const latest = await deps.source.latest(externalId, now);
  if (!latest) return 'unfiled';

  const today = todayInIndia(now);
  const readOn = last ? todayInIndia(last.readAt) : today;
  const revised = addDays(latest.filedOn, CORRECTION_DAYS);
  const correctionLook = today >= revised && readOn < revised;
  const sameReturn = last?.filingRef === latest.formThreeId && last?.filedOn === latest.filedOn;

  if (
    !accept &&
    last &&
    !last.held &&
    !last.valuesHidden &&
    sameReturn &&
    last.sales?.version === SALES_VERSION &&
    !correctionLook &&
    daysBetween(readOn, today) < REREAD_DAYS
  ) {
    await store.touchReading(registrationNo, latest);
    return 'unchanged';
  }

  const { rows, skipped, savedOn, valuesHidden } = rowsOf(await deps.source.form(latest), now);
  const floors = Number(row.facts.floors) || null;
  const units = unitsOf(rows, row.projectType, floors);
  const booked = units.filter((u) => u.booked === true).length;
  const filing = {
    externalId,
    filingRef: latest.formThreeId,
    filedOn: latest.filedOn,
    periodEndsOn: latest.periodEndsOn,
    quarter: latest.quarter,
  };
  const before = last?.unitCount
    ? { filedOn: last.filedOn, units: last.unitCount, booked: last.bookedCount }
    : null;
  // Read again only for newer figures: what was taken before is not doubted twice.
  const again =
    !!last &&
    !last.held &&
    sameReturn &&
    last.unitCount === units.length &&
    last.bookedCount === booked;
  const reasons =
    accept || again
      ? []
      : doubtsAbout(before, {
          filedOn: latest.filedOn,
          units: units.length,
          booked,
          skipped,
          savedOn,
        });
  if (reasons.length) {
    await store.holdReading(registrationNo, filing, {
      reasons,
      filedOn: latest.filedOn,
      units: units.length,
      booked,
    });
    return 'held';
  }
  // A passing GujRERA error must not wipe figures already read from this same filing.
  const sameFiling = last?.filingRef === latest.formThreeId;
  await store.replaceReading(
    registrationNo,
    { ...filing, valuesHidden },
    units,
    valuesHidden ? null : salesOf(rows, row.projectType, latest.filedOn),
  );
  return valuesHidden && sameFiling ? 'unchanged' : 'updated';
}

export interface InventorySummary {
  checked: number;
  updated: number;
  /** "Name: why" for each kept back or not read. */
  held: string[];
  failed: string[];
  /** Names of those with no return filed yet. */
  unfiled: string[];
}

/**
 * Every registration, or those of the named projects; `registrationNo` narrows to one, and `only`
 * to those listed.
 */
export async function checkInventory(
  options: {
    projectIds?: string[];
    registrationNo?: string;
    only?: ReadonlySet<string>;
    accept?: boolean;
  } = {},
  deps: InventoryDeps = inventoryDeps(),
): Promise<InventorySummary> {
  const summary: InventorySummary = {
    checked: 0,
    updated: 0,
    held: [],
    failed: [],
    unfiled: [],
  };
  const rows = await store.inventoryRegistrations(options.projectIds);
  for (const row of rows) {
    if (options.registrationNo && row.registrationNo !== options.registrationNo) continue;
    if (options.only && !options.only.has(row.registrationNo)) continue;
    try {
      const outcome = await checkRegistration(row, deps, { accept: options.accept });
      summary.checked += 1;
      if (outcome === 'updated') summary.updated += 1;
      if (outcome === 'held') summary.held.push(row.name);
      if (outcome === 'unfiled') summary.unfiled.push(row.name);
    } catch (cause) {
      summary.failed.push(`${row.name}: ${cause instanceof Error ? cause.message : 'unknown'}`);
    }
  }
  return summary;
}

export function summaryText({ checked, updated, held, failed, unfiled }: InventorySummary): string {
  return [
    `Checked ${checked} registrations, ${updated} updated.`,
    unfiled.length ? `Nothing filed yet: ${unfiled.join(', ')}.` : '',
    held.length ? `Held for you: ${held.join(', ')}.` : '',
    failed.length ? `Not read: ${failed.join('; ')}` : '',
  ]
    .filter(Boolean)
    .join(' ');
}
