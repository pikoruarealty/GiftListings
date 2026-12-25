/**
 * Empties the database's catalogue tables and fills them from the files (samples and data/real).
 * For local development only: it refuses any database that is not on this machine, and any that
 * holds a project the files do not (one added or imported in the admin), unless SEED_FORCE=1.
 */
import { getTableName, sql as raw } from 'drizzle-orm';
import { getDb } from '../data/db/client';
import * as t from '../data/db/schema';
import { keepMissingCopies } from '../data/db/live';
import { seedUuid } from '../data/db/seed-id';
import { mockCatalog } from '../data/mock/catalog';
import real from '../data/real/projects.json';
import { withoutSamples } from '../data/mock/real-only';

// Sample projects, prices and lists are only for the database tests.
const seed =
  process.env.SEED_SAMPLES === '1'
    ? mockCatalog
    : withoutSamples(
        mockCatalog,
        real.projects.map((p) => p.id),
      );

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set (see .env.example).');
const host = new URL(url).hostname;
if (!['localhost', '127.0.0.1', '::1'].includes(host)) {
  throw new Error(`Refusing to wipe and reseed the database on ${host}.`);
}

const u = seedUuid;
const maybe = (id: string | null) => (id ? u(id) : null);
const when = (iso: string | null) => (iso ? new Date(iso) : null);

const { db, sql } = getDb(url);

const tables = [
  t.projectLive,
  t.sourceRecords,
  t.commuteDestinations,
  t.popularSearches,
  t.featuredSlots,
  t.paymentInstallments,
  t.paymentPlanProjects,
  t.paymentPlans,
  t.documents,
  t.media,
  t.faqs,
  t.nearbyPlaces,
  t.projectAmenities,
  t.amenities,
  t.floorGroups,
  t.configurations,
  t.towers,
  t.reraRegistrations,
  t.projects,
  t.promoterEntities,
  t.developers,
  t.blocks,
  t.zones,
];

const known = new Set(seed.projects.map((p) => u(p.id)));
const added = (await db.select({ id: t.projects.id, name: t.projects.name }).from(t.projects))
  .filter((p) => !known.has(p.id))
  .map((p) => p.name);
if (added.length && process.env.SEED_FORCE !== '1') {
  await sql.end();
  throw new Error(
    `Not reseeding: it would delete ${added.length} project(s) not in the files (${added.join(', ')}). ` +
      'Set SEED_FORCE=1 to delete them anyway.',
  );
}

await db.transaction(async (tx) => {
  const names = tables.map((table) => `"${getTableName(table)}"`).join(', ');
  await tx.execute(raw.raw(`TRUNCATE ${names} RESTART IDENTITY CASCADE`));

  await tx.insert(t.zones).values(seed.zones.map((r) => ({ ...r, id: u(r.id) })));
  await tx
    .insert(t.blocks)
    .values(seed.blocks.map((r) => ({ ...r, id: u(r.id), zoneId: u(r.zoneId) })));
  await tx.insert(t.developers).values(seed.developers.map((r) => ({ ...r, id: u(r.id) })));
  await tx.insert(t.projects).values(
    seed.projects.map((r) => ({
      ...r,
      id: u(r.id),
      developerId: u(r.developerId),
      promoterEntityId: null,
      blockId: u(r.blockId),
      lastVerifiedAt: when(r.lastVerifiedAt),
      createdAt: new Date(r.createdAt),
      updatedAt: new Date(r.updatedAt),
    })),
  );
  await tx.insert(t.reraRegistrations).values(
    seed.rera.map((r) => ({
      ...r,
      registrationCode: /\/([A-Z]{2,3}\d{5,6})\//.exec(r.registrationNo)?.[1] ?? null,
      id: u(r.id),
      projectId: u(r.projectId),
      lastSyncedAt: when(r.lastSyncedAt),
    })),
  );
  await tx.insert(t.towers).values(
    seed.towers.map((r) => ({
      ...r,
      id: u(r.id),
      projectId: u(r.projectId),
      reraRegistrationId: maybe(r.reraRegistrationId),
      unitsAvailable: seed.unlocked.projects[r.projectId]?.towerAvailability[r.id] ?? null,
    })),
  );
  await tx.insert(t.configurations).values(
    seed.configurations.map((r) => ({
      ...r,
      id: u(r.id),
      projectId: u(r.projectId),
      towerId: maybe(r.towerId),
      floorPlanMediaId: maybe(r.floorPlanMediaId),
      unitsAvailable: seed.unlocked.projects[r.projectId]?.configurationAvailability[r.id] ?? null,
    })),
  );
  await tx.insert(t.floorGroups).values(
    seed.floorGroups.map((r) => ({
      ...r,
      id: u(r.id),
      projectId: u(r.projectId),
      floorPlanMediaId: maybe(r.floorPlanMediaId),
    })),
  );
  await tx.insert(t.amenities).values(seed.amenities.map((r) => ({ ...r, id: u(r.id) })));
  await tx.insert(t.projectAmenities).values(
    seed.projectAmenities.map((r) => ({
      projectId: u(r.projectId),
      amenityId: maybe(r.amenityId),
      customLabel: r.customLabel,
    })),
  );
  await tx
    .insert(t.nearbyPlaces)
    .values(seed.nearby.map((r) => ({ ...r, id: u(r.id), projectId: u(r.projectId) })));
  await tx
    .insert(t.faqs)
    .values(seed.faqs.map((r) => ({ ...r, id: u(r.id), projectId: maybe(r.projectId) })));
  await tx.insert(t.media).values(
    seed.media.map((r) => ({
      ...r,
      id: u(r.id),
      projectId: u(r.projectId),
      towerId: maybe(r.towerId),
      configurationId: maybe(r.configurationId),
    })),
  );
  await tx
    .insert(t.documents)
    .values(seed.documents.map((r) => ({ ...r, id: u(r.id), projectId: u(r.projectId) })));
  await tx.insert(t.paymentPlans).values(seed.paymentPlans.map((r) => ({ ...r, id: u(r.id) })));
  await tx
    .insert(t.paymentPlanProjects)
    .values(
      seed.paymentPlanProjects.map((r) => ({ planId: u(r.planId), projectId: u(r.projectId) })),
    );
  await tx
    .insert(t.paymentInstallments)
    .values(seed.installments.map((r) => ({ ...r, id: u(r.id), planId: u(r.planId) })));
  await tx
    .insert(t.featuredSlots)
    .values(seed.featured.map((r) => ({ ...r, id: u(r.id), projectId: u(r.projectId) })));
  await tx
    .insert(t.popularSearches)
    .values(
      (['residential', 'commercial'] as const).flatMap((mode) =>
        seed.popularSearches[mode].map((s) => ({ mode, label: s.label, params: s.params })),
      ),
    );
  await tx.insert(t.commuteDestinations).values(seed.destinations);
});

// What the files mark published gets the copy the site shows.
await keepMissingCopies();

console.log(`Seeded ${seed.projects.length} projects.`);
await sql.end();
