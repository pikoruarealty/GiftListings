/**
 * Reading units on a real database: a new filing is used by itself, a doubtful one waits for a
 * person, and no buyer or unit value is stored. GujRERA is a stand-in.
 */
import { eq } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';
import type { InventorySource, LatestFiling } from '@/lib/rera/inventory';
import { checkInventory, type InventoryDeps } from '../inventory/check';
import { dueRegistrations } from '../inventory/due';
import { runDueJobs, type Job } from '../jobs';
import { getDb } from './client';
import {
  inventoryProjectIds,
  inventoryRegistrations,
  loadInventory,
  loadSales,
  unitReading,
} from './inventory';
import * as t from './schema';

vi.mock('server-only', () => ({}));

const rows = (count: number, booked: number) => ({
  data: {
    formThreeAList: Array.from({ length: count }, (_, i) => ({
      blockName: 'A',
      flatNo: `${Math.floor(i / 4) + 1}0${(i % 4) + 1}`,
      usage: 'Residential',
      carpetArea: 100,
      status: i < booked ? 'BOOKED' : 'UNBOOKED',
      unitConsideration: 10_000_000,
      dateOfAgrrement: '2025-04-01',
      alloteeName: 'A Buyer',
      mobileNumber: '9999999999',
    })),
  },
});

let filing: LatestFiling = {
  formOneId: '1',
  formThreeId: '10',
  filedOn: '2026-07-05',
  periodEndsOn: '2026-06-30',
  quarter: 'Q-1',
};
let form = rows(40, 20);
const source: InventorySource = {
  latest: async () => filing,
  form: async () => form,
};
const deps: InventoryDeps = { source, projectIdOf: async () => '1' };

describe.skipIf(!process.env.DATABASE_URL)('unit inventory', () => {
  const db = () => getDb().db;

  it('reads, holds what looks wrong, and takes it once accepted', async () => {
    const [first] = await inventoryRegistrations();
    const only = { registrationNo: first!.registrationNo };
    const unitsStored = async () =>
      db().select().from(t.reraUnits).where(eq(t.reraUnits.registrationNo, only.registrationNo));

    expect(await checkInventory(only, deps)).toMatchObject({ updated: 1, held: [] });
    expect(await unitsStored()).toHaveLength(40);
    expect((await unitReading(only.registrationNo))?.bookedCount).toBe(20);
    expect(await checkInventory(only, deps)).toMatchObject({ checked: 1, updated: 0 });

    // Half the units gone: kept back, and the site's reading stays.
    filing = { ...filing, formThreeId: '11', filedOn: '2026-10-05' };
    form = rows(20, 10);
    expect(await checkInventory(only, deps)).toMatchObject({ updated: 0, held: [first!.name] });
    expect(await unitsStored()).toHaveLength(40);
    expect((await unitReading(only.registrationNo))?.held?.units).toBe(20);

    expect(await checkInventory({ ...only, accept: true }, deps)).toMatchObject({ updated: 1 });
    expect(await unitsStored()).toHaveLength(20);
    expect((await unitReading(only.registrationNo))?.held).toBeNull();

    const counts = await db()
      .select()
      .from(t.reraUnitCounts)
      .where(eq(t.reraUnitCounts.registrationNo, only.registrationNo));
    expect(counts.map((c) => c.filedOn).sort()).toEqual(['2026-07-05', '2026-10-05']);
  });

  it('keeps the figures when the same filing is next read without values', async () => {
    const [first] = await inventoryRegistrations();
    const only = { registrationNo: first!.registrationNo };
    const figures = async () => (await unitReading(only.registrationNo))?.sales;
    const before = await figures();
    const whole = form;
    const later = { ...deps, source: { ...source, form: async () => hidden } };
    const hidden = { ...rows(20, 10), valuesHidden: true };
    for (const row of hidden.data.formThreeAList) row.unitConsideration = 0;

    await checkInventory({ ...only, accept: true }, later);
    expect(before?.uses.length).toBeGreaterThan(0);
    expect(await figures()).toEqual(before);
    expect((await unitReading(only.registrationNo))?.valuesHidden).toBe(true);

    // Tried again at the next check, not left for a month.
    form = whole;
    expect(await checkInventory(only, deps)).toMatchObject({ updated: 1 });
    expect((await unitReading(only.registrationNo))?.valuesHidden).toBe(false);
  });

  it('dates each figure by the filing it came from, though the reading moves on', async () => {
    const [first] = await inventoryRegistrations();
    const only = { registrationNo: first!.registrationNo };
    const dated = async () => (await unitReading(only.registrationNo))?.sales?.filedOn;
    const whole = filing;
    expect(await dated()).toBe(whole.filedOn);

    // The same form sent in again on a later day, and read without its values.
    const later = { ...whole, filedOn: '2026-10-12' };
    const hidden = { ...rows(20, 10), valuesHidden: true };
    for (const row of hidden.data.formThreeAList) row.unitConsideration = 0;
    await checkInventory(
      { ...only, accept: true },
      { ...deps, source: { latest: async () => later, form: async () => hidden } },
    );
    expect((await unitReading(only.registrationNo))?.filedOn).toBe(later.filedOn);
    expect(await dated()).toBe(whole.filedOn);
    await checkInventory({ ...only, accept: true }, deps);
  });

  it('stores group figures and nothing about a buyer', async () => {
    const [units, readings] = await Promise.all([
      db().select().from(t.reraUnits),
      db().select().from(t.reraUnitReadings),
    ]);
    expect(JSON.stringify(units)).not.toMatch(/Buyer|9999999999|10000000/);
    // Group figures only: every sample unit is worth the same, so a middle value may equal it.
    expect(JSON.stringify(readings)).not.toMatch(/Buyer|9999999999|valueInr/);
    const rates = readings.flatMap((r) => r.sales?.uses ?? []).flatMap((u) => u.yearly);
    expect(rates.length).toBeGreaterThan(0);
    expect(rates.every((r) => r.units >= 10)).toBe(true);
  });

  it('reads the same filing again when the figures are worked out a newer way', async () => {
    const [first] = await inventoryRegistrations();
    const only = { registrationNo: first!.registrationNo };
    await db()
      .update(t.reraUnitReadings)
      .set({ sales: null })
      .where(eq(t.reraUnitReadings.registrationNo, only.registrationNo));
    expect((await dueRegistrations(filing.filedOn)).due).toContain(only.registrationNo);
    expect(await checkInventory(only, deps)).toMatchObject({ updated: 1, held: [] });
    expect((await unitReading(only.registrationNo))?.sales?.filedOn).toBe(filing.filedOn);
  });

  it('reads a registration again only when its next look has come', async () => {
    const [first] = await inventoryRegistrations();
    const { registrationNo } = first!;
    const draft = () =>
      db()
        .update(t.projects)
        .set({ publishStatus: 'draft' })
        .where(eq(t.projects.id, first!.projectId));
    await draft();
    const looked = (day: string, periodEndsOn: string) =>
      db()
        .update(t.reraUnitReadings)
        .set({
          quarter: 'Q-2',
          filedOn: '2026-10-05',
          periodEndsOn,
          held: null,
          valuesHidden: false,
          checkedAt: new Date(`${day}T06:00:00Z`),
        })
        .where(eq(t.reraUnitReadings.registrationNo, registrationNo));
    const due = async (today: string) => (await dueRegistrations(today)).due.has(registrationNo);

    await looked('2026-10-28', '2026-09-30');
    expect(await due('2027-01-09')).toBe(false);
    expect(await due('2027-01-10')).toBe(true);
    // Still the old quarter after that look: tried again two days on.
    await looked('2027-01-10', '2026-09-30');
    expect(await due('2027-01-11')).toBe(false);
    expect(await due('2027-01-12')).toBe(true);
  });

  it('takes a registration with nothing filed yet as waiting, not failed', async () => {
    const [first] = await inventoryRegistrations();
    const fresh = { ...deps, source: { ...source, latest: async () => null } };
    expect(await checkInventory({ registrationNo: first!.registrationNo }, fresh)).toMatchObject({
      checked: 1,
      unfiled: [first!.name],
      failed: [],
    });
  });

  it('offers a published project’s units only', async () => {
    const [first] = await inventoryRegistrations();
    const set = (publishStatus: 'published' | 'draft') =>
      db().update(t.projects).set({ publishStatus }).where(eq(t.projects.id, first!.projectId));

    await set('published');
    expect(await inventoryProjectIds()).toContain(first!.projectId);
    expect((await loadInventory(first!.projectId)).units.length).toBeGreaterThan(0);
    expect((await loadSales(first!.projectId)).length).toBeGreaterThan(0);
    await set('draft');
    expect(await loadSales(first!.projectId)).toEqual([]);
    expect(await inventoryProjectIds()).not.toContain(first!.projectId);
    expect((await loadInventory(first!.projectId)).units).toEqual([]);
    await set('published');
  });

  it('runs a job when due and notes how it went', async () => {
    // Left by an earlier run on the same test database.
    await db().delete(t.siteSettings).where(eq(t.siteSettings.key, 'job:test'));
    let runs = 0;
    const job: Job = {
      key: 'test',
      label: 'Test',
      everyHours: 24,
      run: async () => {
        runs += 1;
        return { ok: true, summary: 'done' };
      },
    };
    expect(await runDueJobs([job])).toEqual(['Test: done']);
    expect(await runDueJobs([job])).toEqual([]);
    expect(runs).toBe(1);
  });
});
