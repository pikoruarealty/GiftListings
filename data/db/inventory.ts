/** The units read from GujRERA, as stored. Callers check who is asking. */
import { asc, eq, inArray } from 'drizzle-orm';
import type { FiledRate, InventoryUnit } from '@/lib/rera/inventory';
import { getDb } from './client';
import * as t from './schema';

const db = () => getDb().db;
/** Postgres takes a limited number of values in one statement. */
const CHUNK = 1000;

export type StoredReading = typeof t.reraUnitReadings.$inferSelect;

/** Every registration with its project, or only those of the named projects. */
export async function inventoryRegistrations(projectIds?: string[]) {
  return db()
    .select({
      registrationNo: t.reraRegistrations.registrationNo,
      sourceUrl: t.reraRegistrations.sourceUrl,
      projectId: t.projects.id,
      name: t.projects.name,
      projectType: t.projects.projectType,
      facts: t.projects.facts,
      publishStatus: t.projects.publishStatus,
      /** Known already if the construction check has read the project. */
      externalId: t.reraProgress.externalId,
    })
    .from(t.reraRegistrations)
    .innerJoin(t.projects, eq(t.projects.id, t.reraRegistrations.projectId))
    .leftJoin(t.reraProgress, eq(t.reraProgress.registrationNo, t.reraRegistrations.registrationNo))
    .where(projectIds ? inArray(t.projects.id, projectIds) : undefined)
    .orderBy(asc(t.projects.name), asc(t.reraRegistrations.seq));
}

export type InventoryRegistration = Awaited<ReturnType<typeof inventoryRegistrations>>[number];

export async function unitReading(registrationNo: string): Promise<StoredReading | null> {
  const [row] = await db()
    .select()
    .from(t.reraUnitReadings)
    .where(eq(t.reraUnitReadings.registrationNo, registrationNo));
  return row ?? null;
}

export async function allUnitReadings(): Promise<StoredReading[]> {
  return db().select().from(t.reraUnitReadings);
}

export async function touchReading(registrationNo: string) {
  await db()
    .update(t.reraUnitReadings)
    .set({ checkedAt: new Date() })
    .where(eq(t.reraUnitReadings.registrationNo, registrationNo));
}

export interface Filing {
  externalId: string;
  filingRef: string;
  filedOn: string;
  periodEndsOn: string | null;
}

/** Notes why a filing is kept back. What is already stored stays as it was. */
export async function holdReading(registrationNo: string, filing: Filing, held: t.HeldReading) {
  const now = new Date();
  await db()
    .insert(t.reraUnitReadings)
    .values({ registrationNo, ...filing, unitCount: 0, bookedCount: 0, held, checkedAt: now })
    .onConflictDoUpdate({
      target: t.reraUnitReadings.registrationNo,
      set: { held, checkedAt: now },
    });
}

/**
 * Swaps a registration's units and figures for a new filing's, all at once. Null `rates` leaves
 * the figures already read.
 */
export async function replaceReading(
  registrationNo: string,
  filing: Filing & { valuesHidden: boolean },
  units: InventoryUnit[],
  rates: FiledRate[] | null,
) {
  const now = new Date();
  const booked = units.filter((u) => u.booked === true).length;
  const values = {
    ...filing,
    unitCount: units.length,
    bookedCount: booked,
    readAt: now,
    checkedAt: now,
    held: null,
  };
  await db().transaction(async (tx) => {
    await tx
      .insert(t.reraUnitReadings)
      .values({ registrationNo, ...values })
      .onConflictDoUpdate({ target: t.reraUnitReadings.registrationNo, set: values });
    await tx.delete(t.reraUnits).where(eq(t.reraUnits.registrationNo, registrationNo));
    if (rates) {
      await tx.delete(t.reraRates).where(eq(t.reraRates.registrationNo, registrationNo));
    }
    for (let i = 0; i < units.length; i += CHUNK) {
      await tx
        .insert(t.reraUnits)
        .values(units.slice(i, i + CHUNK).map((u) => ({ registrationNo, ...u })));
    }
    if (rates?.length) {
      await tx.insert(t.reraRates).values(rates.map((r) => ({ registrationNo, ...r })));
    }
    const count = { unitCount: units.length, bookedCount: booked, readAt: now };
    await tx
      .insert(t.reraUnitCounts)
      .values({ registrationNo, filedOn: filing.filedOn, ...count })
      .onConflictDoUpdate({
        target: [t.reraUnitCounts.registrationNo, t.reraUnitCounts.filedOn],
        set: count,
      });
  });
}
