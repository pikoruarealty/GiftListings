/**
 * Reads the published catalogue from Postgres into the same shape the sample files give.
 * Two rules live here: nothing from an unpublished project is loaded, and availability is kept
 * out of the open rows. A published project is read from the copy taken when it was published
 * (`./live`), so edits reach the site only when they are published.
 */
import { asc, eq, isNull } from 'drizzle-orm';
import { buildCatalog, type Catalog } from '../catalog/catalog';
import { getDb } from './client';
import { liveCopies, omit, readWorking, type LiveCopy } from './live';
import * as t from './schema';

/** Rows several copies can share (a payment plan of two projects), once each. */
const once = <T extends { id: string }>(rows: T[]) => [
  ...new Map(rows.map((r) => [r.id, r])).values(),
];

export async function loadDbCatalog(): Promise<Catalog> {
  const { db } = getDb();
  const [
    zones,
    blocks,
    developers,
    listed,
    amenities,
    general,
    featured,
    popular,
    destinations,
    copies,
    events,
  ] = await Promise.all([
    db.select().from(t.zones).orderBy(asc(t.zones.seq)),
    db.select().from(t.blocks).orderBy(asc(t.blocks.seq)),
    db.select().from(t.developers).orderBy(asc(t.developers.seq)),
    db
      .select({ id: t.projects.id })
      .from(t.projects)
      .where(eq(t.projects.publishStatus, 'published'))
      .orderBy(asc(t.projects.seq)),
    db.select().from(t.amenities).orderBy(asc(t.amenities.seq)),
    db.select().from(t.faqs).where(isNull(t.faqs.projectId)).orderBy(asc(t.faqs.seq)),
    db.select().from(t.featuredSlots).orderBy(asc(t.featuredSlots.seq)),
    db.select().from(t.popularSearches).orderBy(asc(t.popularSearches.seq)),
    db.select().from(t.commuteDestinations).orderBy(asc(t.commuteDestinations.seq)),
    liveCopies(),
    db.select().from(t.events).where(eq(t.events.publishStatus, 'published')),
  ]);

  // Published without a copy should not happen; the working rows are shown rather than nothing.
  const without = await readWorking(listed.filter((p) => !copies.has(p.id)).map((p) => p.id));
  const shown = listed.flatMap((p): LiveCopy[] => {
    const copy = copies.get(p.id) ?? without.get(p.id);
    return copy ? [copy] : [];
  });

  const all = <R>(pick: (copy: LiveCopy) => R[]) => shown.flatMap(pick);
  const published = new Set(listed.map((p) => p.id));
  const used = new Set(shown.map((c) => c.project.developerId));
  const searches = (mode: 'residential' | 'commercial') =>
    popular.filter((s) => s.mode === mode).map((s) => ({ label: s.label, params: s.params }));

  return buildCatalog({
    zones: zones.map((r) => omit(r, 'seq')),
    blocks: blocks.map((r) => omit(r, 'seq', 'mapGeometry')),
    // A developer whose projects are all drafts is not on the site, so their name is not either.
    developers: developers.filter((d) => used.has(d.id)).map((r) => omit(r, 'seq')),
    projects: shown.map((c) => c.project),
    rera: all((c) => c.rera),
    towers: all((c) => c.towers),
    configurations: all((c) => c.configurations),
    floorGroups: all((c) => c.floorGroups),
    amenities: amenities.map((r) => omit(r, 'seq')),
    projectAmenities: all((c) => c.projectAmenities),
    nearby: all((c) => c.nearby),
    faqs: [...general.map((r) => omit(r, 'seq')), ...all((c) => c.faqs)],
    media: all((c) => c.media),
    documents: all((c) => c.documents),
    paymentPlans: once(all((c) => c.paymentPlans)),
    paymentPlanProjects: all((c) => c.paymentPlanProjects),
    installments: once(all((c) => c.installments)),
    featured: featured.filter((f) => published.has(f.projectId)).map((r) => omit(r, 'seq')),
    popularSearches: {
      residential: searches('residential'),
      commercial: searches('commercial'),
    },
    unlocked: {
      projects: Object.fromEntries(shown.map((c) => [c.project.id, c.availability])),
    },
    destinations: destinations.map((r) => omit(r, 'seq')),
    events: events.map((r) =>
      omit(r, 'seq', 'publishStatus', 'newsId', 'changesId', 'createdAt', 'updatedAt'),
    ),
  });
}
