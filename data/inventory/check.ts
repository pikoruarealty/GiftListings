/**
 * Keeps each registration's units as GujRERA's newest filing has them. A new filing is used by
 * itself (user, 2026-12-29); one that looks wrong is held, and the last good one stays, until a
 * person accepts it in the admin.
 */
import { daysBetween, todayInIndia } from '@/lib/dates';
import { createGujreraAdapter } from '@/lib/rera/gujrera';
import {
  createInventorySource,
  doubtsAbout,
  ratesOf,
  rowsOf,
  unitsOf,
  type InventorySource,
} from '@/lib/rera/inventory';
import * as store from '../db/inventory';

/** A filing can be corrected under the same number, so it is read afresh after this long. */
const REREAD_DAYS = 30;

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

export type Outcome = 'unchanged' | 'updated' | 'held';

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
  if (!latest) throw new Error('GujRERA lists no filing for it yet.');

  if (
    !accept &&
    last &&
    !last.held &&
    !last.valuesHidden &&
    last.filingRef === latest.formThreeId &&
    last.filedOn === latest.filedOn &&
    daysBetween(todayInIndia(last.readAt), todayInIndia(now)) < REREAD_DAYS
  ) {
    await store.touchReading(registrationNo);
    return 'unchanged';
  }

  const { rows, skipped, valuesHidden } = rowsOf(await deps.source.form(latest), now);
  const floors = Number(row.facts.floors) || null;
  const units = unitsOf(rows, row.projectType, floors);
  const booked = units.filter((u) => u.booked === true).length;
  const filing = {
    externalId,
    filingRef: latest.formThreeId,
    filedOn: latest.filedOn,
    periodEndsOn: latest.periodEndsOn,
  };
  const before = last?.unitCount
    ? { filedOn: last.filedOn, units: last.unitCount, booked: last.bookedCount }
    : null;
  const reasons = accept
    ? []
    : doubtsAbout(before, { filedOn: latest.filedOn, units: units.length, booked, skipped });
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
    valuesHidden && sameFiling ? null : ratesOf(rows, row.projectType),
  );
  return valuesHidden && sameFiling ? 'unchanged' : 'updated';
}

export interface InventorySummary {
  checked: number;
  updated: number;
  /** "Name: why" for each kept back or not read. */
  held: string[];
  failed: string[];
}

/** Every registration, or those of the named projects; `registrationNo` narrows to one. */
export async function checkInventory(
  options: { projectIds?: string[]; registrationNo?: string; accept?: boolean } = {},
  deps: InventoryDeps = inventoryDeps(),
): Promise<InventorySummary> {
  const summary: InventorySummary = { checked: 0, updated: 0, held: [], failed: [] };
  const rows = await store.inventoryRegistrations(options.projectIds);
  for (const row of rows) {
    if (options.registrationNo && row.registrationNo !== options.registrationNo) continue;
    try {
      const outcome = await checkRegistration(row, deps, { accept: options.accept });
      summary.checked += 1;
      if (outcome === 'updated') summary.updated += 1;
      if (outcome === 'held') summary.held.push(row.name);
    } catch (cause) {
      summary.failed.push(`${row.name}: ${cause instanceof Error ? cause.message : 'unknown'}`);
    }
  }
  return summary;
}

export function summaryText({ checked, updated, held, failed }: InventorySummary): string {
  return [
    `Checked ${checked} registrations, ${updated} updated.`,
    held.length ? `Held for you: ${held.join(', ')}.` : '',
    failed.length ? `Not read: ${failed.join('; ')}` : '',
  ]
    .filter(Boolean)
    .join(' ');
}
