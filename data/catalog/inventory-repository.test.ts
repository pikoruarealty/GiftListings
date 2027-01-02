import { describe, expect, it } from 'vitest';
import { inventoryQueryString, parseInventoryParams } from '@/lib/inventory-params';
import { UnverifiedError } from '../repositories/errors';
import type { InventoryQuery, ProjectSummary, UseSales } from '../types';
import {
  createInventoryRepository,
  type InventoryData,
  type InventorySales,
} from './inventory-repository';

const unit = (number: string, more: Partial<InventoryData['units'][number]> = {}) => ({
  registrationNo: 'R1',
  block: 'A',
  number,
  wing: null,
  floor: number.slice(0, -2),
  unitKind: 'apartment' as const,
  carpetSqft: 600,
  booked: false as boolean | null,
  ...more,
});

const data: InventoryData = {
  readings: [
    { registrationNo: 'R1', projectId: 'p1', filedOn: '2026-10-05', checkedAt: '2026-12-29' },
    { registrationNo: 'R2', projectId: 'old', filedOn: '2020-01-27', checkedAt: '2026-12-29' },
    { registrationNo: 'R3', projectId: 'draft', filedOn: '2026-10-05', checkedAt: '2026-12-29' },
  ],
  units: [
    unit('101', { booked: true }),
    unit('201'),
    unit('301', { carpetSqft: 1200 }),
    unit('401', { floor: null }),
    unit('501', { unitKind: 'office', carpetSqft: 900 }),
    unit('101', { registrationNo: 'R2' }),
    unit('201', { registrationNo: 'R2' }),
    unit('301', { registrationNo: 'R2' }),
    unit('401', { registrationNo: 'R2' }),
    unit('501', { registrationNo: 'R2' }),
    unit('101', { registrationNo: 'R3' }),
  ],
};

const figure = (name: UseSales['use'], booked: number): UseSales => ({
  use: name,
  booked: booked ? [{ quarter: '2025-1', units: booked }] : [],
  undated: 0,
  quarterly: [],
  yearly: [],
  sizes: [],
  sizeYears: null,
});
const filed = (registrationNo: string, filedOn: string, uses: UseSales[]): InventorySales => ({
  registrationNo,
  checkedAt: '2026-12-29T06:00:00Z',
  sales: { version: 1, filedOn, uses },
});

const sales: Record<string, InventorySales[]> = {
  p1: [
    filed('R1', '2026-10-05', [figure('home', 8), figure('shop', 0)]),
    filed('R9', '2020-01-27', [figure('home', 2)]),
    filed('R8', '2026-10-05', [figure('home', 0)]),
  ],
  draft: [filed('R3', '2026-10-05', [figure('home', 8)])],
};

const summary = (id: string) =>
  ({
    id,
    slug: id,
    name: id,
    developer: { slug: 'dev', name: 'Dev' },
    block: { slug: 'block-1', name: 'Block 1' },
    stage: 'under_construction',
    possessionDate: '2030-12-31',
  }) as ProjectSummary;

/** The project repository knows published projects only. */
const projects = {
  getSummariesByIds: async (ids: string[]) => ids.filter((id) => id !== 'draft').map(summary),
};

const repository = createInventoryRepository(
  {
    load: async () => data,
    sales: async (id) => sales[id] ?? [],
    projectIds: async () => ['p1', 'old'],
  },
  projects,
  (token) => token.value === 'good',
  () => new Date('2026-12-29T06:00:00Z'),
);
const token = (value: string) => ({ value, phoneE164: '+919999999999', expiresAt: '' });
const query: InventoryQuery = { mode: 'residential', status: 'not_booked' };
const search = async (more: Partial<InventoryQuery> = {}) =>
  repository.search({ ...query, ...more });

describe('filed figures', () => {
  it('keeps each filing’s figures under its own date, leaving out what has no dated agreement', async () => {
    const [now, old, ...rest] = await repository.getSales('p1');
    expect(rest).toEqual([]);
    expect(now).toMatchObject({ filedOn: '2026-10-05', checkedOn: '2026-12-29', old: false });
    expect(now!.uses.map((u) => u.use)).toEqual(['home']);
    expect(old).toMatchObject({ filedOn: '2020-01-27', old: true });
  });

  it('gives none for an unpublished project', async () => {
    expect(await repository.getSales('draft')).toEqual([]);
  });
});

describe('unit search', () => {
  it('counts published projects only, current filings before old ones', async () => {
    const rows = await search();
    expect(rows.map((r) => [r.project.id, r.matching, r.old])).toEqual([
      ['p1', 3, false],
      ['old', 5, true],
    ]);
    expect(rows[0]).toMatchObject({ total: 4, booked: 1, filedOn: '2026-10-05' });
  });

  it('counts each side’s own units', async () => {
    const [row] = await search({ mode: 'commercial' });
    expect(row).toMatchObject({ total: 1, matching: 1, matchingMinSqft: 900 });
  });

  it('filters by size and floor, leaving out a unit that states no floor', async () => {
    expect((await search({ projectSlug: 'p1', minSqft: 1000 }))[0]!.matching).toBe(1);
    expect((await search({ projectSlug: 'p1', minFloor: 1 }))[0]!.matching).toBe(2);
    expect(await search({ projectSlug: 'p1', maxFloor: 1 })).toEqual([]);
  });

  it('filters by the project’s own facts', async () => {
    expect(await search({ stage: 'ready_to_move' })).toEqual([]);
    expect(await search({ completionBy: 2029 })).toEqual([]);
    expect(await search({ completionBy: 2030 })).toHaveLength(2);
  });

  it('gives counts by size with no unit number', async () => {
    const counts = await repository.getCounts('p1');
    expect(counts).toMatchObject({ total: 5, booked: 1 });
    expect(counts!.bands).toEqual([
      { use: 'home', minSqft: 500, maxSqft: 999, total: 3, notBooked: 2 },
      { use: 'home', minSqft: 1000, maxSqft: 1999, total: 1, notBooked: 1 },
      { use: 'office', minSqft: 500, maxSqft: 999, total: 1, notBooked: 1 },
    ]);
    for (const open of [counts, await search(), await repository.listOptions('residential')]) {
      expect(JSON.stringify(open)).not.toMatch(/"number"|"401"/);
    }
  });
});

describe('unit list', () => {
  it('needs a code that holds', async () => {
    await expect(repository.listUnits('p1', token('forged'))).rejects.toBeInstanceOf(
      UnverifiedError,
    );
  });

  it('keeps shops out of the tower letters and with the only tower of their block', async () => {
    const shop = { unitKind: 'retail_showroom' as const, floor: 'GF' };
    const mixed = createInventoryRepository(
      {
        load: async () => ({
          readings: data.readings.slice(0, 1),
          units: [
            unit('101', { wing: 'A' }),
            unit('S-1', { ...shop, wing: 'S' }),
            unit('GF-01', shop),
            unit('101', { block: 'B', wing: 'B1' }),
            unit('201', { block: 'B', wing: 'B2' }),
            unit('GF-02', { ...shop, block: 'B' }),
          ],
        }),
        sales: async () => [],
        projectIds: async () => ['p1'],
      },
      projects,
      () => true,
    );
    const list = await mixed.listUnits('p1', token('good'));
    expect(list!.buildings.map((b) => [b.kind, b.name, b.units.length])).toEqual([
      ['tower', 'A', 3],
      ['tower', 'B1', 1],
      ['tower', 'B2', 1],
      ['rest', 'B', 1],
    ]);
  });

  it('gives a published project’s units by tower, and nothing of a draft', async () => {
    const list = await repository.listUnits('p1', token('good'));
    expect(list!.buildings).toHaveLength(1);
    expect(list!.buildings[0]!.units).toHaveLength(5);
    expect(await repository.listUnits('draft', token('good'))).toBeNull();
  });
});

describe('filters in the address', () => {
  it('reads what it writes and leaves the usual values out', () => {
    expect(inventoryQueryString(query)).toBe('');
    const narrow = { ...query, mode: 'commercial', status: 'all', minSqft: 500, maxFloor: 0 };
    const text = inventoryQueryString(narrow as InventoryQuery);
    expect(parseInventoryParams(Object.fromEntries(new URLSearchParams(text)))).toMatchObject(
      narrow,
    );
  });

  it('ignores what it does not understand', () => {
    expect(
      parseInventoryParams({ mode: 'x', status: 'sold', min: '-1', project: '../a', by: '12' }),
    ).toEqual({ mode: 'residential', status: 'not_booked' });
  });
});
