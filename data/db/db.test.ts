/**
 * Needs a running, seeded database: `bun run db:up && bun run db:migrate && bun run db:seed`,
 * then `bun run test:db`. Skipped by the plain `bun run test`.
 */
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { createBlockRepository } from '../catalog/block-repository';
import { createCommuteService } from '../catalog/commute-service';
import { createDeveloperRepository } from '../catalog/developer-repository';
import { createProjectRepository } from '../catalog/project-repository';
import { loadMockCatalog, mockCatalog } from '../mock/catalog';
import { isValidMockToken, issueMockToken } from '../mock/token';
import type { Mode, ProjectQuery } from '../types';
import { getDb } from './client';
import { createDbLeadStore } from './leads';
import { listLeads, setFollowUp } from './lead-admin';
import { loadDbCatalog } from './load';
import * as t from './schema';
import { seedUuid } from './seed-id';

const repos = (load: typeof loadDbCatalog) => ({
  // Travel times made up from the position alone, so both sources are asked the same thing.
  projects: createProjectRepository(load, isValidMockToken, async (from) =>
    from.map((p) => ({ minutes: Math.round((p.lat - 23) * 100), distanceKm: 1 })),
  ),
  blocks: createBlockRepository(load),
  developers: createDeveloperRepository(load),
  commute: createCommuteService(load),
});

/** Sample-data ids, so they can be turned into the UUIDs the database holds. */
const seedIds = new Set(
  Object.values(mockCatalog)
    .filter(Array.isArray)
    .flatMap((rows) => rows as { id?: string }[])
    .flatMap((r) => (r.id ? [r.id] : [])),
);
// Commute destinations keep their readable ids.
mockCatalog.destinations.forEach((d) => seedIds.delete(d.id));

/** Same ids and same instants, however each source writes them. */
function normalise(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalise);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [seedIds.has(k) ? seedUuid(k) : k, normalise(v)]),
    );
  }
  if (typeof value !== 'string') return value;
  if (seedIds.has(value)) return seedUuid(value);
  return /^\d{4}-\d\d-\d\dT/.test(value) ? Date.parse(value) : value;
}

describe.skipIf(!process.env.DATABASE_URL)('database catalogue', () => {
  const file = repos(loadMockCatalog);
  const database = repos(loadDbCatalog);
  const modes: Mode[] = ['residential', 'commercial'];
  const same = async (run: (r: typeof file) => Promise<unknown>, dbRun = run) =>
    expect(normalise(await dbRun(database))).toEqual(normalise(await run(file)));

  it('lists and filters like the sample files', async () => {
    const amenity = mockCatalog.projectAmenities.find((a) => a.amenityId)!.amenityId!;
    for (const mode of modes) {
      const variants: Partial<ProjectQuery>[] = [
        {},
        { sort: 'newest' },
        { sort: 'price_asc' },
        { sort: 'price_desc' },
        { sort: 'possession' },
        { offerMode: 'rent' },
        { offerMode: 'lease' },
        { bedrooms: [3] },
        { text: 'block 41' },
        { priceMaxInr: 15_000_000 },
        { areaMinSqft: 1000 },
        { stages: ['under_construction'] },
        { regZone: 'sez' },
        { maxMetroKm: 1 },
        { reraOnly: true, withPhotos: true },
        {
          commute: {
            to: { name: 'Airport', lat: 23.0747, lng: 72.6242 },
            travelMode: 'drive',
            maxMinutes: 16,
          },
        },
      ];
      for (const v of variants) await same((r) => r.projects.list({ mode, ...v }));
      await same(
        (r) => r.projects.list({ mode, amenityIds: [amenity] }),
        (r) => r.projects.list({ mode, amenityIds: [seedUuid(amenity)] }),
      );
      await same((r) => r.projects.listFeatured(mode));
      await same((r) => r.projects.listNewLaunches(mode, 5));
      await same((r) => r.projects.listFilterOptions(mode));
      await same((r) => r.projects.listPopularSearches(mode));
      await same((r) => r.projects.suggest('a', mode, 8));
      await same((r) => r.blocks.listBlocks(mode));
    }
  });

  it('gives the same project, block and developer pages', async () => {
    await same((r) => r.projects.listAllSlugs());
    for (const { id, slug, developerId, blockId } of mockCatalog.projects) {
      await same((r) => r.projects.getBySlug(slug));
      await same(
        (r) => r.projects.listRelated(id, 4),
        (r) => r.projects.listRelated(seedUuid(id), 4),
      );
      await same(
        (r) => r.projects.getSummariesByIds([id]),
        (r) => r.projects.getSummariesByIds([seedUuid(id)]),
      );
      await same(
        (r) => r.developers.listProjects(developerId),
        (r) => r.developers.listProjects(seedUuid(developerId)),
      );
      await same(
        (r) => r.blocks.listProjects(blockId, 'commercial'),
        (r) => r.blocks.listProjects(seedUuid(blockId), 'commercial'),
      );
    }
    await same((r) => r.developers.list());
    await same((r) => r.developers.listAllSlugs());
    await same((r) => r.blocks.listZones());
    await same((r) => r.blocks.listAllSlugs());
    await same((r) => r.blocks.listGeneralFaqs());
    await same((r) => r.commute.listDestinations());
  });

  it('gives a verified number the same gated files and availability', async () => {
    const token = issueMockToken('+919876543210', 60_000);
    for (const { id } of mockCatalog.projects) {
      await same(
        (r) => r.projects.getUnlocked(id, token),
        (r) => r.projects.getUnlocked(seedUuid(id), token),
      );
    }
  });

  it('keeps availability and gated addresses off the open page', async () => {
    for (const { slug } of mockCatalog.projects) {
      const page = JSON.stringify(await database.projects.getBySlug(slug));
      expect(page).not.toContain('unitsAvailable');
      const detail = (await database.projects.getBySlug(slug))!;
      const gated = [...detail.media, ...detail.documents].filter((m) => m.accessTier === 'otp');
      expect(gated.every((m) => m.url === null)).toBe(true);
    }
  });

  it('loads nothing from a project that is not published', async () => {
    const { db } = getDb();
    const [copy] = await db.select().from(t.projects).limit(1);
    const id = seedUuid('test-draft');
    const { seq, ...row } = copy!;
    void seq; // numbered by the database
    await db.delete(t.projects).where(eq(t.projects.id, id));
    await db.insert(t.projects).values({ ...row, id, slug: 'test-draft', publishStatus: 'draft' });
    await db.insert(t.faqs).values({ projectId: id, question: 'Draft?', answer: 'Draft.' });
    try {
      const catalog = await loadDbCatalog();
      expect(catalog.projects.some((p) => p.id === id)).toBe(false);
      expect(catalog.faqs.some((f) => f.projectId === id)).toBe(false);
      expect(await database.projects.getBySlug('test-draft')).toBeNull();
    } finally {
      await db.delete(t.projects).where(eq(t.projects.id, id));
    }
  });
});

describe.skipIf(!process.env.DATABASE_URL)('stored leads', () => {
  // A number no one holds: 90000 00000 is kept for this test and its rows are removed.
  const phone = '+919000000000';
  const lead = {
    token: issueMockToken(phone, 60_000),
    projectId: seedUuid('prj-skyline'),
    projectSlug: 'aurelia-skyline-residences',
    projectName: 'Aurelia Skyline Residences',
    configurationIds: [],
    configurationLabels: [],
    email: null,
    consent: {
      purpose: 'enquiry' as const,
      consentTextVersion: 'test',
      acceptedAt: new Date().toISOString(),
      pageUrl: '/',
    },
    attribution: { utmSource: 'test' },
  };

  it('keeps one person per number, each consent, and a reference per lead', async () => {
    const { db } = getDb();
    const mine = eq(t.customers.phoneE164, phone);
    await db.delete(t.customers).where(mine);
    const store = createDbLeadStore();
    const context = { userAgent: 'test', verified: false };
    try {
      const visit = await store.saveSiteVisit(
        { ...lead, name: 'Test', scheduledAt: '2026-12-30T11:00:00+05:30', notes: null },
        context,
      );
      const download = await store.saveEnquiry(
        { ...lead, kind: 'brochure', name: null, message: null },
        context,
      );
      expect(visit.reference).toMatch(/^SV-\d{4,}$/);
      expect(download.reference).toMatch(/^GL-\d{4,}$/);

      const people = await db.select().from(t.customers).where(mine);
      expect(people).toHaveLength(1);
      const listed = await store.listByPhone(phone);
      expect(listed.map((r) => r.reference).sort()).toEqual(
        [download.reference, visit.reference].sort(),
      );
      expect(listed.find((r) => r.type === 'site_visit')!.scheduledAt).toBe(
        '2026-12-30T11:00:00+05:30',
      );
      // The download gave no name; the one from the visit stays. A test code verifies nobody.
      expect(people[0]).toMatchObject({ name: 'Test', phoneVerifiedAt: null });
      const byCustomer = people[0]!.id;
      const consents = await db
        .select()
        .from(t.consentLog)
        .where(eq(t.consentLog.customerId, byCustomer));
      expect(consents).toHaveLength(2);
      const [stored] = await db
        .select()
        .from(t.enquiries)
        .where(eq(t.enquiries.customerId, byCustomer));
      expect(stored).toMatchObject({ status: 'new', crmSyncStatus: 'pending', utmSource: 'test' });

      // What the admin sees, and the staff's own tick, which leaves the CRM's status alone.
      const mineInAdmin = async () => (await listLeads()).leads.filter((l) => l.phone === phone);
      const [newest, older] = await mineInAdmin();
      expect(newest).toMatchObject({
        reference: download.reference,
        kind: 'brochure',
        name: 'Test',
        phoneVerified: false,
        followUp: 'new',
        crm: 'pending',
        consents: [{ purpose: 'enquiry', version: 'test' }],
      });
      expect(older!.scheduledAt).toBe(new Date('2026-12-30T11:00:00+05:30').toISOString());
      expect(await setFollowUp('enquiry', newest!.id, 'contacted')).toBe(true);
      // A visit's id is not an enquiry's.
      expect(await setFollowUp('enquiry', older!.id, 'closed')).toBe(false);
      expect((await mineInAdmin()).map((l) => l.followUp)).toEqual(['contacted', 'new']);
    } finally {
      await db.delete(t.customers).where(mine);
    }
  });
});
