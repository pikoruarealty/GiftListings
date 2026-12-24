/**
 * Reads the published catalogue from Postgres into the same shape the sample files give.
 * Two rules live here: nothing from an unpublished project is loaded, and availability is kept
 * out of the open rows.
 */
import { asc, eq } from 'drizzle-orm';
import { buildCatalog, type Catalog } from '../catalog/catalog';
import { getDb } from './client';
import * as t from './schema';

const iso = (d: Date | null) => d?.toISOString() ?? null;

/** Drops the columns a catalogue row does not carry. */
function omit<T extends object, K extends keyof T>(row: T, ...keys: K[]): Omit<T, K> {
  const out = { ...row };
  for (const key of keys) delete out[key];
  return out;
}

export async function loadDbCatalog(): Promise<Catalog> {
  const { db } = getDb();
  const [
    zones,
    blocks,
    developers,
    projects,
    rera,
    towers,
    configurations,
    floorGroups,
    amenities,
    projectAmenities,
    nearby,
    faqs,
    media,
    documents,
    paymentPlans,
    paymentPlanProjects,
    installments,
    featured,
    popular,
    destinations,
  ] = await Promise.all([
    db.select().from(t.zones).orderBy(asc(t.zones.seq)),
    db.select().from(t.blocks).orderBy(asc(t.blocks.seq)),
    db.select().from(t.developers).orderBy(asc(t.developers.seq)),
    db
      .select()
      .from(t.projects)
      .where(eq(t.projects.publishStatus, 'published'))
      .orderBy(asc(t.projects.seq)),
    db.select().from(t.reraRegistrations).orderBy(asc(t.reraRegistrations.seq)),
    db.select().from(t.towers).orderBy(asc(t.towers.seq)),
    db.select().from(t.configurations).orderBy(asc(t.configurations.seq)),
    db.select().from(t.floorGroups).orderBy(asc(t.floorGroups.seq)),
    db.select().from(t.amenities).orderBy(asc(t.amenities.seq)),
    db.select().from(t.projectAmenities).orderBy(asc(t.projectAmenities.seq)),
    db.select().from(t.nearbyPlaces).orderBy(asc(t.nearbyPlaces.seq)),
    db.select().from(t.faqs).orderBy(asc(t.faqs.seq)),
    db.select().from(t.media).orderBy(asc(t.media.seq)),
    db.select().from(t.documents).orderBy(asc(t.documents.seq)),
    db.select().from(t.paymentPlans).orderBy(asc(t.paymentPlans.seq)),
    db.select().from(t.paymentPlanProjects).orderBy(asc(t.paymentPlanProjects.seq)),
    db.select().from(t.paymentInstallments).orderBy(asc(t.paymentInstallments.seq)),
    db.select().from(t.featuredSlots).orderBy(asc(t.featuredSlots.seq)),
    db.select().from(t.popularSearches).orderBy(asc(t.popularSearches.seq)),
    db.select().from(t.commuteDestinations).orderBy(asc(t.commuteDestinations.seq)),
  ]);

  const published = new Set(projects.map((p) => p.id));
  const live = <T extends { projectId: string }>(rows: T[]) =>
    rows.filter((r) => published.has(r.projectId));

  const liveTowers = live(towers);
  const liveConfigurations = live(configurations);
  const planLinks = live(paymentPlanProjects);
  const livePlans = new Set(planLinks.map((l) => l.planId));
  const searches = (mode: 'residential' | 'commercial') =>
    popular.filter((s) => s.mode === mode).map((s) => ({ label: s.label, params: s.params }));

  const counts = (rows: { id: string; unitsAvailable: number | null }[]) =>
    Object.fromEntries(rows.map((r) => [r.id, r.unitsAvailable ?? 0]));

  return buildCatalog({
    zones: zones.map((r) => omit(r, 'seq')),
    blocks: blocks.map((r) => ({ ...omit(r, 'seq'), mapGeometry: r.mapGeometry ?? null })),
    // A developer whose projects are all drafts is not on the site, so their name is not either.
    developers: developers
      .filter((d) => projects.some((p) => p.developerId === d.id))
      .map((r) => omit(r, 'seq')),
    projects: projects.map((r) => ({
      ...omit(r, 'seq', 'boundary'),
      lastVerifiedAt: iso(r.lastVerifiedAt),
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    })),
    rera: live(rera).map((r) => ({
      ...omit(r, 'seq', 'registrationCode'),
      lastSyncedAt: iso(r.lastSyncedAt),
    })),
    towers: liveTowers.map((r) => omit(r, 'seq', 'unitsAvailable')),
    configurations: liveConfigurations.map((r) => omit(r, 'seq', 'unitsAvailable')),
    floorGroups: live(floorGroups).map((r) => omit(r, 'seq')),
    amenities: amenities.map((r) => omit(r, 'seq')),
    projectAmenities: live(projectAmenities).map((r) => omit(r, 'seq')),
    nearby: live(nearby).map((r) => omit(r, 'seq')),
    faqs: faqs
      .filter((f) => f.projectId === null || published.has(f.projectId))
      .map((r) => omit(r, 'seq')),
    media: live(media).map((r) => omit(r, 'seq')),
    documents: live(documents).map((r) => omit(r, 'seq')),
    paymentPlans: paymentPlans.filter((p) => livePlans.has(p.id)).map((r) => omit(r, 'seq')),
    paymentPlanProjects: planLinks.map((r) => omit(r, 'seq')),
    installments: installments.filter((i) => livePlans.has(i.planId)).map((r) => omit(r, 'seq')),
    featured: live(featured).map((r) => omit(r, 'seq')),
    popularSearches: {
      residential: searches('residential'),
      commercial: searches('commercial'),
    },
    unlocked: {
      projects: Object.fromEntries(
        projects.map((p) => [
          p.id,
          {
            configurationAvailability: counts(
              liveConfigurations.filter((c) => c.projectId === p.id),
            ),
            towerAvailability: counts(liveTowers.filter((w) => w.projectId === p.id)),
          },
        ]),
      ),
    },
    destinations: destinations.map((r) => omit(r, 'seq')),
  });
}
