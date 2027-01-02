/** Which registrations GujRERA is to be read for today (`lib/rera/filing-schedule`). */
import { todayInIndia } from '@/lib/dates';
import { nextLookOn } from '@/lib/rera/filing-schedule';
import { SALES_VERSION } from '@/lib/rera/sales';
import { allUnitReadings, inventoryRegistrations } from '../db/inventory';
import { allReadings } from '../db/updates';

export interface Due {
  /** Registration numbers. */
  due: Set<string>;
  /** When the first of the others is next looked at. */
  nextOn: string | null;
}

export async function dueRegistrations(today: string): Promise<Due> {
  const [registrations, units, progress] = await Promise.all([
    inventoryRegistrations(),
    allUnitReadings(),
    allReadings(),
  ]);
  const unitsOf = new Map(units.map((r) => [r.registrationNo, r]));
  const progressOf = new Map(progress.map((r) => [r.registrationNo, r]));
  const due = new Set<string>();
  const later: string[] = [];
  for (const { registrationNo, publishStatus } of registrations) {
    const read = unitsOf.get(registrationNo);
    // One stored before the return's name was kept is read now, to learn it.
    const on = nextLookOn(
      read?.quarter
        ? {
            ...read,
            checkedOn: todayInIndia(read.checkedAt),
            complete: !read.held && !read.valuesHidden,
          }
        : null,
      today,
    );
    // A published project's progress is read with its units; one behind them is read now.
    const progressFiledOn = progressOf.get(registrationNo)?.reading.filedOn;
    const behind =
      publishStatus === 'published' &&
      (!progressOf.has(registrationNo) ||
        (!!read && !!progressFiledOn && progressFiledOn < read.filedOn && !read.held));
    // Figures worked out an older way are worked out again without waiting for the next return.
    const outdated =
      !!read && !read.held && !read.valuesHidden && read.sales?.version !== SALES_VERSION;
    if (on <= today || behind || outdated) due.add(registrationNo);
    else later.push(on);
  }
  return { due, nextOn: later.sort()[0] ?? null };
}
