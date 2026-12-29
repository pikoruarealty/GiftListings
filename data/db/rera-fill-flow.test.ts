/**
 * Making and filling a project from GujRERA on a real database: what was typed stays, and a
 * wrong registration number is turned away. GujRERA and the router are stand-ins.
 */
import { eq } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';
import type { RegulatorRecord } from '@/lib/rera/types';
import { fetchFromRera, importFromRera, type FillDeps } from '../admin/import';
import { getParts, getProject, updateProject } from '../admin/projects';
import { getDb } from './client';
import * as t from './schema';

vi.mock('server-only', () => ({}));

const NUMBER = 'PR/GJ/GANDHINAGAR/GANDHINAGAR/Others/CAA99001/010125';
const OTHER = 'PR/GJ/GANDHINAGAR/GANDHINAGAR/Others/CAA99002/010125';

const record = (registrationNumber: string, blockNo = 46) =>
  ({
    registrationNumber,
    externalProjectId: '1',
    projectName: 'Fill Test Towers',
    promoterName: 'Fill Test Builders',
    projectType: 'Residential',
    registeredFrom: '2025-04-01',
    completionDate: '2029-12-31',
    address: `Plot No. ${blockNo}K of Block ${blockNo}, GIFT City`,
    totalUnits: 2,
    landAreaSqm: 4000,
    coveredParkingSlots: 20,
    constructionProgressPercent: 10,
    declaredAmenityKeys: [],
    sourceUrl: 'https://gujrera.gujarat.gov.in/',
    blocks: [],
    details: {
      planPassingAuthority: 'GIFT Urban Development Authority',
      boundary: [],
      towers: [],
      towerCount: null,
      promoterWebsite: 'filltest.in',
      filing: {
        blocks: ['A', 'B'].map((name) => ({ name, progressPercent: 10, floors: 12, lifts: 2 })),
      },
    },
  }) as unknown as RegulatorRecord;

const deps: FillDeps = {
  read: async (number) => ({
    record: record(number, number === OTHER ? 56 : 46),
    units: [
      { block: 'A', number: '101', carpetSqm: 90, usage: 'Residential', booked: true },
      { block: 'B', number: '101', carpetSqm: 90, usage: 'Residential', booked: false },
    ],
  }),
  distances: async () => {},
};

describe.skipIf(!process.env.DATABASE_URL)('filling from GujRERA', () => {
  const db = () => getDb().db;

  it('imports with everything GujRERA gives, then fills only what is emptied', async () => {
    await db().delete(t.projects).where(eq(t.projects.name, 'Fill Test Towers'));
    const { id } = await importFromRera(NUMBER, null, undefined, deps);
    const made = (await getProject(id))!;
    expect(made.project).toMatchObject({
      launchDate: null,
      possessionDate: '2029-12-31',
      footprint: '46K',
      totalUnits: 2,
      publishStatus: 'draft',
    });
    expect(made.rera[0]).toMatchObject({ approvingAuthority: 'GIFT Urban Development Authority' });
    expect(made.configurations).toHaveLength(1);
    expect((await getParts(id)).towers.map((w) => w.name)).toEqual(['A', 'B']);

    await updateProject(id, { possessionDate: '2030-06-30', footprint: null });
    await db().update(t.towers).set({ unitsTotal: null }).where(eq(t.towers.projectId, id));
    const again = await fetchFromRera(id, NUMBER, deps);
    expect(again.filled).toEqual(['plot', 'tower details']);
    expect((await getParts(id)).towers.map((w) => w.unitsTotal)).toEqual([1, 1]);
    expect((await getProject(id))!.project.possessionDate).toBe('2030-06-30');

    // A code stands for the number already there; another block's number is turned away.
    expect((await fetchFromRera(id, 'CAA99001', deps)).filled).toEqual([]);
    await expect(fetchFromRera(id, OTHER, deps)).rejects.toThrow(/block 56/);
    expect((await getProject(id))!.rera).toHaveLength(1);

    await db().delete(t.projects).where(eq(t.projects.id, id));
  });
});
