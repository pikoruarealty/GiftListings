/**
 * Needs a running, seeded database: `bun run db:up && bun run db:migrate && bun run db:seed`,
 * then `bun run test:db`. Skipped by the plain `bun run test`.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { eq, like } from 'drizzle-orm';
import sharp from 'sharp';
import { describe, expect, it, vi } from 'vitest';
import { createBlockRepository } from '../catalog/block-repository';
import { createCommuteService } from '../catalog/commute-service';
import { createDeveloperRepository } from '../catalog/developer-repository';
import { createProjectRepository } from '../catalog/project-repository';
import { loadMockCatalog, mockCatalog } from '../mock/catalog';
import { isValidMockToken, issueMockToken } from '../mock/token';
import type { Mode, ProjectQuery } from '../types';
import { getDb } from './client';
import { createDbAlertStore } from './alerts';
import { createDbCrmStore } from './crm';
import { createDbLeadStore } from './leads';
import { listLeads, setFollowUp } from './lead-admin';
import { loadDbCatalog } from './load';
import { saveEvent as saveAnalyticsEvent } from './analytics';
import { saveEvent } from './events';
import { keepLive } from './live';
import {
  applyRetention,
  erasePerson,
  fileRequest,
  listRequests,
  monthsAfter,
  personDataByPhone,
} from './privacy';
import {
  addPlace,
  deleteFaq,
  deletePlan,
  deleteSource,
  deleteTower,
  listAddedPlaces,
  listParts,
  moveFaq,
  recordSource,
  removePlace,
  saveFaq,
  savePlan,
  saveTower,
  setFeatured,
} from './project-parts';
import * as t from './schema';
import { seedUuid } from './seed-id';
import { MEDIA_DIR, removeUpload, savePicture } from '../../lib/uploads';

// The admin's data functions refuse to load outside a server without this.
vi.mock('server-only', () => ({}));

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
      language: 'en' as const,
      acceptedAt: new Date().toISOString(),
      pageUrl: '/',
    },
    attribution: { utmSource: 'test' },
  };

  it('keeps one open quotation or tour per project, and only its owner cancels it', async () => {
    const { db } = getDb();
    const mine = eq(t.customers.phoneE164, phone);
    await db.delete(t.customers).where(mine);
    const store = createDbLeadStore();
    const context = { userAgent: 'test', verified: true };
    const ask = (kind: 'quotation' | 'virtual_tour' | 'brochure') =>
      store.saveEnquiry({ ...lead, kind, name: 'Test', message: 'Corner unit' }, context);
    const waiting = async () => (await createDbCrmStore().pendingLeads(1000)).map((l) => l.id);
    try {
      // Two taps at once make one request.
      const both = await Promise.all([ask('quotation'), ask('quotation')]);
      expect(both[0].id).toBe(both[1].id);
      expect(both.filter((r) => r.already)).toHaveLength(1);
      const first = both[0];
      const tour = await ask('virtual_tour');
      expect(tour.already).toBeUndefined();
      expect(await waiting()).toEqual(expect.arrayContaining([first.id, tour.id]));

      expect(await store.cancelEnquiry(first.id, '+919000000001')).toBe(false);
      expect(await store.cancelEnquiry((await ask('brochure')).id, phone)).toBe(false);
      expect(await store.cancelEnquiry(first.id, phone)).toBe(true);
      expect(await store.cancelEnquiry(first.id, phone)).toBe(false);
      expect(await waiting()).not.toContain(first.id);
      const listed = await store.listByPhone(phone);
      expect(listed.find((r) => r.id === first.id)!.status).toBe('cancelled');
      expect(listed.find((r) => r.id === tour.id)!.status).toBe('new');

      // Cancelled, so asking again is a new request.
      const again = await ask('quotation');
      expect(again.id).not.toBe(first.id);
      expect(again.already).toBeUndefined();
    } finally {
      await db.delete(t.customers).where(mine);
    }
  });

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

describe.skipIf(!process.env.DATABASE_URL)('what the admin adds to a project', () => {
  const projectId = seedUuid('prj-skyline');
  const slug = 'aurelia-skyline-residences';
  // As the site shows it once the changes are published.
  const page = async () => {
    await keepLive(projectId);
    return (await createProjectRepository(loadDbCatalog, isValidMockToken).getBySlug(slug))!;
  };

  it('orders FAQs as set and removes them', async () => {
    const before = (await listParts(projectId)).faqs.map((f) => f.question);
    await saveFaq(projectId, null, { question: 'First added?', answer: 'Yes.' });
    await saveFaq(projectId, null, { question: 'Second added?', answer: 'Yes.' });
    const added = (await listParts(projectId)).faqs.slice(before.length);
    await moveFaq(projectId, added[1]!.id, -1);
    expect((await page()).faqs.map((f) => f.question)).toEqual([
      ...before,
      'Second added?',
      'First added?',
    ]);
    for (const faq of added) await deleteFaq(projectId, faq.id);
    expect((await page()).faqs.map((f) => f.question)).toEqual(before);
  });

  it('keeps a tower’s available count off the open page, and unit types when it goes', async () => {
    await saveTower(projectId, null, {
      name: 'Test tower',
      floors: 20,
      unitsTotal: 80,
      unitsAvailable: 7,
      constructionStatus: 'under_construction',
      progressPct: 40,
      expectedCompletion: '2028-03-01',
    });
    const tower = (await listParts(projectId)).towers.find((w) => w.name === 'Test tower')!;
    const open = (await page()).towers.find((w) => w.id === tower.id)!;
    expect(open).toMatchObject({ name: 'Test tower', progressPct: 40 });
    expect(open).not.toHaveProperty('unitsAvailable');

    const { db } = getDb();
    const [unit] = await db
      .select()
      .from(t.configurations)
      .where(eq(t.configurations.projectId, projectId))
      .limit(1);
    await db
      .update(t.configurations)
      .set({ towerId: tower.id })
      .where(eq(t.configurations.id, unit!.id));
    await deleteTower(projectId, tower.id);
    const kept = (await page()).configurations.find((c) => c.id === unit!.id)!;
    expect(kept.towerId).toBeNull();
    await db
      .update(t.configurations)
      .set({ towerId: unit!.towerId })
      .where(eq(t.configurations.id, unit!.id));
  });

  it('replaces a plan’s steps together, only on its own project', async () => {
    const values = { name: 'Test plan', planType: 'other' as const };
    const steps = [
      { percent: 10, milestone: 'Booking', dueNote: null },
      { percent: 90, milestone: 'Possession', dueNote: null },
    ];
    expect(await savePlan(projectId, null, values, steps)).toBe(true);
    const plan = (await listParts(projectId)).plans.find((p) => p.name === 'Test plan')!;
    await savePlan(projectId, plan.id, values, [
      { percent: 100, milestone: 'Booking', dueNote: null },
    ]);
    const shown = (await page()).paymentPlans.find((p) => p.id === plan.id)!;
    expect(shown.installments.map((i) => i.percent)).toEqual([100]);

    expect(await savePlan(seedUuid('test-nowhere'), plan.id, values, steps)).toBe(false);
    await deletePlan(projectId, plan.id);
    const { db } = getDb();
    expect(await db.select().from(t.paymentPlans).where(eq(t.paymentPlans.id, plan.id))).toEqual(
      [],
    );
  });

  it('adds a place measured by car and leaves the automatic ones alone', async () => {
    await addPlace(projectId, {
      name: 'Test airport',
      category: 'airport',
      lat: 23.07,
      lng: 72.62,
      distanceKm: 19.4,
      travelTimeMin: 31,
    });
    const place = (await listAddedPlaces(projectId)).find((p) => p.name === 'Test airport')!;
    expect((await page()).nearbyPlaces.find((p) => p.id === place.id)).toMatchObject({
      travelTimeMin: 31,
      distanceSource: 'openstreetmap',
    });
    const metro = (await page()).nearbyPlaces.find((p) => p.category === 'metro')!;
    await removePlace(projectId, metro.id);
    await removePlace(projectId, place.id);
    const after = (await page()).nearbyPlaces.map((p) => p.id);
    expect(after).toContain(metro.id);
    expect(after).not.toContain(place.id);
  });

  it('shows the featured projects in the order set, one side at a time', async () => {
    const repo = createProjectRepository(loadDbCatalog, isValidMockToken);
    const ids = async (mode: Mode) => (await repo.listFeatured(mode)).map((s) => s.project.id);
    const [home, office] = [await ids('residential'), await ids('commercial')];
    const reversed = [...home].reverse();
    await setFeatured('residential', reversed);
    expect(await ids('residential')).toEqual(reversed);
    expect(await ids('commercial')).toEqual(office);
    await setFeatured('residential', []);
    expect(await ids('residential')).toEqual([]);
    await setFeatured('residential', home);
  });
});

describe.skipIf(!process.env.DATABASE_URL)('a published project being edited', () => {
  const projectId = seedUuid('prj-skyline');
  const site = async () => {
    const catalog = await loadDbCatalog();
    return {
      overview: catalog.projects.find((p) => p.id === projectId)?.overview,
      questions: catalog.faqs.filter((f) => f.projectId === projectId).map((f) => f.question),
      pictures: catalog.media.filter((m) => m.projectId === projectId).map((m) => m.url),
    };
  };
  const setOverview = (overview: string) =>
    getDb().db.update(t.projects).set({ overview }).where(eq(t.projects.id, projectId));

  it('keeps the published version on the site until it is published again', async () => {
    const { pendingChanges, setPublished } = await import('../admin/projects');
    const changed = async () => (await pendingChanges([projectId])).get(projectId);
    await keepLive(projectId);
    const before = await site();
    expect(await changed()).toEqual([]);
    try {
      await setOverview('Edited, not yet published.');
      await saveFaq(projectId, null, { question: 'Draft only?', answer: 'Yes.' });
      expect(await site()).toEqual(before);
      expect(await changed()).toEqual(['Description', 'FAQs']);

      await setPublished(projectId, true);
      expect((await site()).overview).toBe('Edited, not yet published.');
      expect((await site()).questions).toContain('Draft only?');
      expect(await changed()).toEqual([]);

      await setPublished(projectId, false);
      expect((await site()).overview).toBeUndefined();
      expect(await changed()).toBeUndefined();
    } finally {
      await setOverview(before.overview!);
      const added = (await listParts(projectId)).faqs.find((f) => f.question === 'Draft only?');
      if (added) await deleteFaq(projectId, added.id);
      await setPublished(projectId, true);
    }
  });

  it('keeps a removed picture’s file while the site still shows it', async () => {
    const { addMedia, deleteMedia, setPublished } = await import('../admin/projects');
    const saved = await savePicture(
      await sharp({ create: { width: 8, height: 8, channels: 3, background: '#000' } })
        .png()
        .toBuffer(),
      'test-picture',
    );
    const file = join(MEDIA_DIR, saved.url.split('/').pop()!);
    const id = await addMedia({
      projectId,
      kind: 'photo',
      title: 'Test picture',
      altText: 'Test picture',
      accessTier: 'open',
      isArtistImpression: false,
      sort: 99,
      ...saved,
    });
    try {
      await setPublished(projectId, true);
      await deleteMedia(projectId, id);
      expect((await site()).pictures).toContain(saved.url);
      expect(existsSync(file)).toBe(true);

      await setPublished(projectId, true);
      expect((await site()).pictures).not.toContain(saved.url);
      expect(existsSync(file)).toBe(false);
    } finally {
      await removeUpload(saved.url);
    }
  });
});

describe.skipIf(!process.env.DATABASE_URL)('privacy', () => {
  // Kept for these tests; their rows are removed.
  const phone = '+919000000001';
  const lead = (marketing?: 'granted' | 'withdrawn') => ({
    token: issueMockToken(phone, 60_000),
    projectId: seedUuid('prj-skyline'),
    projectSlug: 'aurelia-skyline-residences',
    projectName: 'Aurelia Skyline Residences',
    configurationIds: [],
    configurationLabels: [],
    email: null,
    kind: 'brochure' as const,
    name: 'Privacy Test',
    message: null,
    consent: {
      purpose: 'enquiry' as const,
      consentTextVersion: 'test',
      language: 'gu' as const,
      acceptedAt: '1999-01-01T00:00:00Z',
      pageUrl: '/',
      marketing,
    },
    attribution: {},
  });
  const remove = async () => {
    const { db } = getDb();
    await db.delete(t.customers).where(eq(t.customers.phoneE164, phone));
    await db.delete(t.customers).where(like(t.customers.phoneE164, 'erased:%'));
  };
  const person = async (id: string) =>
    (await getDb().db.select().from(t.customers).where(eq(t.customers.id, id)))[0]!;
  const context = { userAgent: 'test', verified: true };

  it('stamps consent on the server and keeps the optional tick apart', async () => {
    await remove();
    const store = createDbLeadStore();
    await store.saveEnquiry(lead('granted'), context);
    await store.saveEnquiry(lead('withdrawn'), context);
    const data = (await personDataByPhone(phone))!;
    expect(data.agreements.every((a) => a.at > '2000' && a.language === 'gu')).toBe(true);
    const marketing = data.agreements.filter((a) => a.purpose === 'marketing');
    expect(marketing.map((a) => a.agreed)).toEqual([true, false]);
    // Asked again nothing: the second lead keeps the time of the first tick.
    const contact = data.agreements.filter((a) => a.purpose === 'enquiry');
    expect(contact[1]!.at).toBe(contact[0]!.at);
    await remove();
  });

  it('files an unproven request without acting on it', async () => {
    await remove();
    await createDbLeadStore().saveEnquiry(lead(), context);
    const request = await fileRequest({
      phoneE164: phone,
      kind: 'erasure',
      details: null,
      verified: false,
    });
    expect(request).toMatchObject({ status: 'open', phoneVerified: false });
    expect((await personDataByPhone(phone))!.doNotContact).toBe(false);
    await remove();
  });

  it('stops contact at once, erases only after a year, and keeps the consent proof', async () => {
    await remove();
    await createDbLeadStore().saveEnquiry(lead('granted'), context);
    await fileRequest({ phoneE164: phone, kind: 'erasure', details: 'please', verified: true });
    const [listed] = (await listRequests()).filter((r) => r.phone === phone);
    expect(listed).toMatchObject({ status: 'open', doNotContact: true });
    const id = listed!.customerId;

    expect(await erasePerson(id)).toBe('early');
    expect((await applyRetention({ dryRun: true })).erased).toBe(0);
    const inAYear = monthsAfter(new Date(), 13);
    expect((await applyRetention({ now: inAYear })).erased).toBe(1);

    expect(await person(id)).toMatchObject({ name: null, email: null, erasedAt: expect.any(Date) });
    expect((await person(id)).phoneE164).toMatch(/^erased:[0-9a-f]{32}$/);
    const { db } = getDb();
    expect(await db.select().from(t.enquiries).where(eq(t.enquiries.customerId, id))).toEqual([]);
    const proof = await db.select().from(t.consentLog).where(eq(t.consentLog.customerId, id));
    expect(proof.length).toBeGreaterThan(0);
    expect(proof.every((c) => c.userAgent === null)).toBe(true);
    expect(await erasePerson(id, inAYear)).toBe('none');
    await remove();
  });

  it('erases at two years without being asked, not before', async () => {
    await remove();
    await createDbLeadStore().saveEnquiry(lead(), context);
    const at = (months: number) =>
      applyRetention({ now: monthsAfter(new Date(), months), dryRun: true });
    expect((await at(23)).erased).toBe(0);
    expect((await at(25)).erased).toBeGreaterThanOrEqual(1);
    await remove();
  });

  it('lets a proven person withdraw and be heard from again', async () => {
    await remove();
    const store = createDbLeadStore();
    await store.saveEnquiry(lead('granted'), context);
    const request = await fileRequest({
      phoneE164: phone,
      kind: 'withdraw',
      details: null,
      verified: true,
    });
    expect(request.status).toBe('done');
    expect((await personDataByPhone(phone))!.doNotContact).toBe(true);
    await store.saveEnquiry(lead(), context);
    expect((await personDataByPhone(phone))!.doNotContact).toBe(false);
    await remove();
  });
});

describe.skipIf(!process.env.DATABASE_URL)('copying a brochure reading into a project', () => {
  it('fills a unit type that is already listed instead of failing or repeating it', async () => {
    const { applyReading } = await import('../admin/reading');
    const { db } = getDb();
    const projectId = seedUuid('prj-skyline');
    const units = () =>
      db.select().from(t.configurations).where(eq(t.configurations.projectId, projectId));
    const before = await units();
    const home = before.find((c) => c.unitKind === 'apartment')!;
    const [record] = await db
      .insert(t.sourceRecords)
      .values({
        projectId,
        source: 'brochure',
        data: {
          overview: '',
          highlights: [],
          specifications: [],
          amenities: [],
          facts: {},
          units: [
            {
              label: 'Type A',
              unitKind: 'apartment',
              bedrooms: home.bedrooms,
              areaSqft: home.carpetAreaSqft,
              areaMaxSqft: null,
              superBuiltUpSqft: null,
              areaBasis: 'carpet',
              page: 1,
            },
          ],
        },
      })
      .returning({ id: t.sourceRecords.id });
    try {
      await applyReading(projectId, {
        overview: false,
        highlights: false,
        specifications: false,
        amenities: false,
        facts: false,
        units: [0],
      });
      expect(await units()).toHaveLength(before.length);
    } finally {
      await db.delete(t.sourceRecords).where(eq(t.sourceRecords.id, record!.id));
    }
  });
});

describe.skipIf(!process.env.DATABASE_URL)('events and sources', () => {
  it('shows a published event and never a draft', async () => {
    const { db } = getDb();
    const base = {
      summary: '',
      startsOn: '2999-01-01',
      endsOn: '2999-01-02',
      sourceName: 'test',
      checkedOn: '2026-12-26',
    };
    await saveEvent(null, { ...base, title: 'Shown', publishStatus: 'published' });
    await saveEvent(null, { ...base, title: 'Held back', publishStatus: 'draft' });
    try {
      const titles = (await loadDbCatalog()).events.map((e) => e.title);
      expect(titles).toContain('Shown');
      expect(titles).not.toContain('Held back');
    } finally {
      await db.delete(t.events).where(eq(t.events.sourceName, 'test'));
    }
  });

  it('keeps one entry per kind of source, adding what it was used for', async () => {
    const { db } = getDb();
    const id = seedUuid('prj-skyline');
    const sources = async () =>
      (await db.select().from(t.projects).where(eq(t.projects.id, id)))[0]!.sources;
    await recordSource(id, 'brochure', ['details']);
    await recordSource(id, 'brochure', ['sizes']);
    expect(await sources()).toMatchObject([{ kind: 'brochure', covers: ['details', 'sizes'] }]);
    await deleteSource(id, 'brochure');
    expect(await sources()).toEqual([]);
  });
});

describe.skipIf(!process.env.DATABASE_URL)('alerts in the database', () => {
  const phone = '+919999900001';
  const email = 'alerts-test@example.com';
  const request = {
    query: 'bedrooms=2',
    language: 'en',
    consentTextVersion: 'alerts-test',
    pageUrl: '/',
    userAgent: null,
  };
  const remove = async () => {
    const { db } = getDb();
    // Only this test's own rows: deleting the person removes their alert with them.
    await db.delete(t.alerts).where(eq(t.alerts.email, email));
    await db.delete(t.customers).where(eq(t.customers.phoneE164, phone));
    await db.delete(t.customers).where(like(t.customers.phoneE164, 'erased:%'));
  };

  it('keeps one alert per number, and "STOP" ends it with a record', async () => {
    await remove();
    const store = createDbAlertStore();
    const id = await store.saveWhatsApp({ ...request, phoneE164: phone, verified: true });
    const again = await store.saveWhatsApp({
      ...request,
      query: 'bedrooms=3',
      phoneE164: phone,
      verified: true,
    });
    expect(again).toBe(id);
    expect(await store.listActive()).toEqual([
      expect.objectContaining({ id, to: phone, query: 'bedrooms=3', proved: true }),
    ]);

    const project = '00000000-0000-4000-8000-000000000001';
    await store.remember(id, [project]);
    await store.sent(id, [project], new Date());
    expect([...(await store.knownProjects(id))]).toEqual([project]);

    expect(await store.stopByPhone(phone)).toBe('en');
    expect(await store.stopByPhone(phone)).toBeNull();
    expect(await store.listActive()).toEqual([]);
    const data = (await personDataByPhone(phone))!;
    expect(data.alerts).toEqual([expect.objectContaining({ search: 'bedrooms=3', on: false })]);
    expect(data.agreements.at(-1)).toMatchObject({ purpose: 'whatsapp_updates', agreed: false });
    await remove();
  });

  it('starts an email alert only when confirmed, and holds a change until then', async () => {
    await remove();
    const store = createDbAlertStore();
    const id = await store.requestEmail({ ...request, email });
    expect(await store.listActive()).toEqual([]);
    expect(await store.confirm(id)).toBe(true);
    await store.requestEmail({ ...request, query: 'bedrooms=4', email });
    expect((await store.get(id))!.query).toBe('bedrooms=2');
    await store.confirm(id);
    expect(await store.get(id)).toMatchObject({ query: 'bedrooms=4', pending: null });
    await remove();
  });

  it('removes alerts when their time is up, and on erasure', async () => {
    await remove();
    const store = createDbAlertStore();
    const unconfirmed = await store.requestEmail({ ...request, email });
    await applyRetention({ now: new Date(Date.now() + 8 * 86_400_000) });
    expect(await store.get(unconfirmed)).toBeNull();

    const stopped = await store.requestEmail({ ...request, email });
    await store.confirm(stopped);
    await store.stop(stopped);
    await applyRetention({ now: monthsAfter(new Date(), 11) });
    expect(await store.get(stopped)).not.toBeNull();
    await applyRetention({ now: monthsAfter(new Date(), 13) });
    expect(await store.get(stopped)).toBeNull();

    const own = await store.saveWhatsApp({ ...request, phoneE164: phone, verified: true });
    await applyRetention({ now: monthsAfter(new Date(), 25) });
    expect(await store.get(own)).toBeNull();
    await remove();
  });
});

describe.skipIf(!process.env.DATABASE_URL)('leads and the CRM', () => {
  const phone = '+919999900002';
  const remove = async () => {
    await getDb().db.delete(t.customers).where(eq(t.customers.phoneE164, phone));
  };

  it('holds what is waiting, takes newer statuses only, and passes an opt-out once', async () => {
    await remove();
    const project = mockCatalog.projects[0]!;
    const saved = await createDbLeadStore().saveEnquiry(
      {
        token: { value: 'x', phoneE164: phone, expiresAt: '2999-01-01T00:00:00Z' },
        projectId: seedUuid(project.id),
        projectSlug: project.slug,
        projectName: project.name,
        configurationIds: [],
        configurationLabels: [],
        kind: 'brochure',
        name: null,
        email: null,
        message: null,
        consent: {
          purpose: 'enquiry',
          consentTextVersion: 'crm-test',
          language: 'en',
          acceptedAt: '',
          pageUrl: '/p',
        },
        attribution: {},
      },
      { userAgent: null, verified: true },
    );
    const store = createDbCrmStore();
    const mine = async () => (await store.pendingLeads(1000)).find((l) => l.id === saved.id);
    expect(await mine()).toMatchObject({
      type: 'enquiry',
      phone,
      phoneVerified: true,
      consent: { textVersion: 'crm-test', pageUrl: '/p' },
    });

    const sentAt = new Date('2026-12-23T12:00:00Z');
    await store.markSent('enquiry', saved.id, 'crm-1', 'new', sentAt);
    expect(await mine()).toBeUndefined();
    const read = async () =>
      (await getDb().db.select().from(t.enquiries).where(eq(t.enquiries.id, saved.id)))[0]!;
    const state = { status: 'qualified' as const, advisor: null, scheduledAt: null };
    await store.applyState('enquiry', saved.id, state, new Date('2026-12-23T13:00:00Z'));
    // An older report arriving late changes nothing.
    await store.applyState(
      'enquiry',
      saved.id,
      { ...state, status: 'contacted' },
      new Date('2026-12-23T12:30:00Z'),
    );
    expect((await read()).status).toBe('qualified');
    expect((await store.toCheck(new Date(), 1000)).map((l) => l.id)).toContain(saved.id);

    const found = (await store.findLead(saved.id))!;
    const own = async () => (await store.optOutsToSend(1000)).filter((p) => p.phone === phone);
    await getDb()
      .db.update(t.customers)
      .set({ doNotContactAt: new Date() })
      .where(eq(t.customers.id, found.customerId));
    const [due] = await own();
    await store.optOutSent(due!.id, due!.at);
    expect(await own()).toEqual([]);

    const eventId = '00000000-0000-4000-8000-00000000c001';
    await store.forget(eventId);
    expect(await store.firstTime(eventId)).toBe(true);
    expect(await store.firstTime(eventId)).toBe(false);
    await store.forget(eventId);
    await remove();
  });

  it('lets a visitor move or cancel only their own visit, and passes it to the CRM', async () => {
    const phone = '+919000000077';
    const remove = () => getDb().db.delete(t.customers).where(eq(t.customers.phoneE164, phone));
    await remove();
    const project = mockCatalog.projects[0]!;
    const leads = createDbLeadStore();
    const saved = await leads.saveSiteVisit(
      {
        token: { value: 'x', phoneE164: phone, expiresAt: '2999-01-01T00:00:00Z' },
        projectId: seedUuid(project.id),
        projectSlug: project.slug,
        projectName: project.name,
        configurationIds: [],
        configurationLabels: [],
        name: 'Visitor',
        email: null,
        scheduledAt: '2027-01-10T11:00:00+05:30',
        notes: null,
        consent: {
          purpose: 'site_visit',
          consentTextVersion: 'crm-test',
          language: 'en',
          acceptedAt: '',
          pageUrl: '/p',
        },
        attribution: {},
      },
      { userAgent: null, verified: true },
    );
    const store = createDbCrmStore();
    const row = async () =>
      (await getDb().db.select().from(t.siteVisits).where(eq(t.siteVisits.id, saved.id)))[0]!;
    const waiting = async () => (await store.visitChanges(1000)).find((v) => v.id === saved.id);
    const later = { scheduledAt: '2027-01-11T12:00:00+05:30' };

    expect(await leads.changeVisit(saved.id, '+919000000078', later)).toBe(false);
    expect(await leads.changeVisit(saved.id, phone, later)).toBe(true);
    // Not in the CRM yet: there is nothing there to change.
    expect(await waiting()).toBeUndefined();

    await store.markSent('site_visit', saved.id, 'crm-v', 'requested', new Date());
    const first = (await waiting())!;
    expect(first).toMatchObject({ crmId: 'crm-v', change: later });

    // The CRM's older news does not undo what the visitor just asked for.
    await store.applyState(
      'site_visit',
      saved.id,
      { status: 'confirmed', advisor: null, scheduledAt: new Date('2027-01-10T05:30:00Z') },
      new Date('2999-01-01T00:00:00Z'),
    );
    expect((await row()).scheduledAt.toISOString()).toBe('2027-01-11T06:30:00.000Z');

    // A second change made while the first is being sent stays waiting.
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(await leads.changeVisit(saved.id, phone, { cancel: true })).toBe(true);
    await store.visitChangeDone(
      saved.id,
      first.change.at,
      { status: 'requested', scheduledAt: null },
      new Date(),
    );
    const second = (await waiting())!;
    expect(second.change.cancel).toBe(true);
    await store.visitChangeDone(
      saved.id,
      second.change.at,
      { status: 'cancelled', scheduledAt: null },
      new Date(),
    );
    expect(await waiting()).toBeUndefined();
    expect((await row()).status).toBe('cancelled');
    expect(await leads.changeVisit(saved.id, phone, later)).toBe(false);
    await remove();
  });
});

describe.skipIf(!process.env.DATABASE_URL)('the browsing record and lead tiers', () => {
  // Kept for these tests; their rows are removed.
  const phones = ['+919000000003', '+919000000004'] as const;
  const browser = {
    visitor: '33333333-3333-4333-8333-333333333333',
    visit: '44444444-4444-4444-8444-444444444444',
  };
  const lead = (phone: string) => ({
    token: issueMockToken(phone, 60_000),
    projectId: seedUuid('prj-skyline'),
    projectSlug: 'aurelia-skyline-residences',
    projectName: 'Aurelia Skyline Residences',
    configurationIds: [],
    configurationLabels: [],
    email: null,
    kind: 'price_details' as const,
    name: 'Tier Test',
    message: null,
    consent: {
      purpose: 'enquiry' as const,
      consentTextVersion: 'test',
      language: 'en' as const,
      acceptedAt: new Date().toISOString(),
      pageUrl: '/',
    },
    attribution: {},
  });
  const context = { userAgent: 'test', verified: true, browser };
  const remove = async () => {
    const { db } = getDb();
    for (const phone of phones) {
      await db.delete(t.customers).where(eq(t.customers.phoneE164, phone));
    }
    await db.delete(t.customers).where(like(t.customers.phoneE164, 'erased:%'));
    await db.delete(t.browsingEvents).where(eq(t.browsingEvents.visitorId, browser.visitor));
  };
  const held = () =>
    getDb()
      .db.select()
      .from(t.browsingEvents)
      .where(eq(t.browsingEvents.visitorId, browser.visitor));
  const mine = async (phone: string) => (await listLeads()).leads.find((l) => l.phone === phone)!;

  it('joins a browser to its own person only, and removes the record with them', async () => {
    await remove();
    const view = {
      ...browser,
      name: 'view' as const,
      screen: 'project' as const,
      item: 'aurelia-skyline-residences',
      source: null,
      action: null,
      seconds: null,
      device: 'phone' as const,
    };
    for (let i = 0; i < 3; i += 1) await saveAnalyticsEvent(view);
    await saveAnalyticsEvent({ ...view, name: 'time', seconds: 1500 });
    const store = createDbLeadStore();
    await store.saveEnquiry(lead(phones[0]), context);
    expect((await held()).map((e) => e.name).sort()).toEqual([
      'sent',
      'time',
      'view',
      'view',
      'view',
    ]);

    // The same browser, another number: a shared device. Its browsing is not theirs.
    await store.saveEnquiry(lead(phones[1]), context);
    const first = await mine(phones[0]);
    // Prices opened (3), 25 minutes (8) and a project seen three times (1).
    expect(first).toMatchObject({ tier: 'hot', tierPoints: 12 });
    expect(first.looked).toEqual([{ name: 'Aurelia Skyline Residences', views: 3, seconds: 1500 }]);
    expect(first.spentSeconds).toBe(1500);
    expect((await mine(phones[1])).looked).toEqual([]);

    const data = (await personDataByPhone(phones[0]))!;
    expect(data.browsing).toHaveLength(6);

    const [person] = await getDb()
      .db.select()
      .from(t.customers)
      .where(eq(t.customers.phoneE164, phones[0]));
    expect(await erasePerson(person!.id, monthsAfter(new Date(), 13))).toBe('erased');
    expect(await held()).toEqual([]);
    await remove();
  });

  it('drops a browsing record after 13 months', async () => {
    await remove();
    await getDb()
      .db.insert(t.browsingEvents)
      .values({
        visitorId: browser.visitor,
        visitId: browser.visit,
        name: 'view',
        screen: 'home',
        device: 'phone',
        at: monthsAfter(new Date(), -14),
      });
    await applyRetention();
    expect(await held()).toEqual([]);
    await remove();
  });
});
