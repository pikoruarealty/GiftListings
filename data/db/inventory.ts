/** The units read from GujRERA, as stored. Callers check who is asking. */
import { and, asc, eq, gt, inArray } from 'drizzle-orm';
import type { InventoryData, InventoryRates } from '../catalog/inventory-repository';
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

/** Notes a look that found the stored return unchanged. */
export async function touchReading(
  registrationNo: string,
  { quarter, periodEndsOn }: Pick<Filing, 'quarter' | 'periodEndsOn'>,
) {
  await db()
    .update(t.reraUnitReadings)
    .set({ checkedAt: new Date(), quarter, periodEndsOn })
    .where(eq(t.reraUnitReadings.registrationNo, registrationNo));
}

export interface Filing {
  externalId: string;
  filingRef: string;
  filedOn: string;
  periodEndsOn: string | null;
  quarter: string | null;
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
 * the figures already read, each still dated by the filing it came from.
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
      const { filedOn } = filing;
      await tx.insert(t.reraRates).values(rates.map((r) => ({ registrationNo, filedOn, ...r })));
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

/** Readings the site may show: a published project's, with units in them. */
const listed = () =>
  and(eq(t.projects.publishStatus, 'published'), gt(t.reraUnitReadings.unitCount, 0));

export async function inventoryProjectIds(): Promise<string[]> {
  const rows = await db()
    .selectDistinct({ id: t.projects.id })
    .from(t.reraUnitReadings)
    .innerJoin(
      t.reraRegistrations,
      eq(t.reraRegistrations.registrationNo, t.reraUnitReadings.registrationNo),
    )
    .innerJoin(t.projects, eq(t.projects.id, t.reraRegistrations.projectId))
    .where(listed());
  return rows.map((r) => r.id);
}

/** What the site shows units of: the readings of published projects, or one's, and their units. */
export async function loadInventory(projectId?: string): Promise<InventoryData> {
  const shown = and(listed(), projectId ? eq(t.projects.id, projectId) : undefined);
  const [readings, units] = await Promise.all([
    db()
      .select({
        registrationNo: t.reraUnitReadings.registrationNo,
        projectId: t.projects.id,
        filedOn: t.reraUnitReadings.filedOn,
        checkedAt: t.reraUnitReadings.checkedAt,
      })
      .from(t.reraUnitReadings)
      .innerJoin(
        t.reraRegistrations,
        eq(t.reraRegistrations.registrationNo, t.reraUnitReadings.registrationNo),
      )
      .innerJoin(t.projects, eq(t.projects.id, t.reraRegistrations.projectId))
      .where(shown),
    db()
      .select({
        registrationNo: t.reraUnits.registrationNo,
        block: t.reraUnits.block,
        number: t.reraUnits.number,
        wing: t.reraUnits.wing,
        floor: t.reraUnits.floor,
        unitKind: t.reraUnits.unitKind,
        carpetSqft: t.reraUnits.carpetSqft,
        balconySqft: t.reraUnits.balconySqft,
        booked: t.reraUnits.booked,
      })
      .from(t.reraUnits)
      .innerJoin(
        t.reraUnitReadings,
        eq(t.reraUnitReadings.registrationNo, t.reraUnits.registrationNo),
      )
      .innerJoin(
        t.reraRegistrations,
        eq(t.reraRegistrations.registrationNo, t.reraUnits.registrationNo),
      )
      .innerJoin(t.projects, eq(t.projects.id, t.reraRegistrations.projectId))
      .where(shown)
      .orderBy(asc(t.reraUnits.seq)),
  ]);
  return {
    readings: readings.map((r) => ({ ...r, checkedAt: r.checkedAt.toISOString() })),
    units,
  };
}

/** A published project's group figures, each with the day of its filing. */
export async function loadRates(projectId: string): Promise<InventoryRates[]> {
  const rows = await db()
    .select({
      registrationNo: t.reraRates.registrationNo,
      filedOn: t.reraRates.filedOn,
      checkedAt: t.reraUnitReadings.checkedAt,
      unitKind: t.reraRates.unitKind,
      kind: t.reraRates.kind,
      year: t.reraRates.year,
      units: t.reraRates.units,
      midPerSqftInr: t.reraRates.midPerSqftInr,
    })
    .from(t.reraRates)
    .innerJoin(
      t.reraUnitReadings,
      eq(t.reraUnitReadings.registrationNo, t.reraRates.registrationNo),
    )
    .innerJoin(
      t.reraRegistrations,
      eq(t.reraRegistrations.registrationNo, t.reraRates.registrationNo),
    )
    .innerJoin(t.projects, eq(t.projects.id, t.reraRegistrations.projectId))
    .where(and(listed(), eq(t.projects.id, projectId)))
    .orderBy(asc(t.reraRegistrations.seq));
  return rows.map((r) => ({ ...r, checkedAt: r.checkedAt.toISOString() }));
}
