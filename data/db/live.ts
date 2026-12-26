/**
 * The published version of each project: a copy taken when it is published. The site shows the
 * copy, so the tables can hold what the admin is working on until it is published again.
 */
import { asc, eq, inArray } from 'drizzle-orm';
import type * as row from '../catalog/rows';
import { getDb } from './client';
import * as t from './schema';

export interface LiveCopy {
  project: row.ProjectRow;
  rera: row.ReraRow[];
  towers: row.TowerRow[];
  configurations: row.ConfigurationRow[];
  floorGroups: row.FloorGroupRow[];
  projectAmenities: row.ProjectAmenityRow[];
  nearby: row.NearbyRow[];
  faqs: row.FaqRow[];
  media: row.MediaRow[];
  documents: row.DocumentRow[];
  paymentPlans: row.PaymentPlanRow[];
  paymentPlanProjects: row.PaymentPlanProjectRow[];
  installments: row.InstallmentRow[];
  /** Kept apart from the open rows, as in the catalogue: it is behind the code. */
  availability: row.UnlockedSeed['projects'][string];
}

const iso = (d: Date | null) => d?.toISOString() ?? null;

/** Drops the columns a catalogue row does not carry. */
export function omit<T extends object, K extends keyof T>(value: T, ...keys: K[]): Omit<T, K> {
  const out = { ...value };
  for (const key of keys) delete out[key];
  return out;
}

const counts = (rows: { id: string; unitsAvailable: number | null }[]) =>
  Object.fromEntries(rows.map((r) => [r.id, r.unitsAvailable ?? 0]));

/** These projects as the tables hold them now, published or not. */
export async function readWorking(ids: string[]): Promise<Map<string, LiveCopy>> {
  if (!ids.length) return new Map();
  const { db } = getDb();
  const [
    projects,
    rera,
    towers,
    configurations,
    floorGroups,
    projectAmenities,
    nearby,
    faqs,
    media,
    documents,
    links,
  ] = await Promise.all([
    db.select().from(t.projects).where(inArray(t.projects.id, ids)),
    db
      .select()
      .from(t.reraRegistrations)
      .where(inArray(t.reraRegistrations.projectId, ids))
      .orderBy(asc(t.reraRegistrations.seq)),
    db.select().from(t.towers).where(inArray(t.towers.projectId, ids)).orderBy(asc(t.towers.seq)),
    db
      .select()
      .from(t.configurations)
      .where(inArray(t.configurations.projectId, ids))
      .orderBy(asc(t.configurations.seq)),
    db
      .select()
      .from(t.floorGroups)
      .where(inArray(t.floorGroups.projectId, ids))
      .orderBy(asc(t.floorGroups.seq)),
    db
      .select()
      .from(t.projectAmenities)
      .where(inArray(t.projectAmenities.projectId, ids))
      .orderBy(asc(t.projectAmenities.seq)),
    db
      .select()
      .from(t.nearbyPlaces)
      .where(inArray(t.nearbyPlaces.projectId, ids))
      .orderBy(asc(t.nearbyPlaces.seq)),
    db.select().from(t.faqs).where(inArray(t.faqs.projectId, ids)).orderBy(asc(t.faqs.seq)),
    db.select().from(t.media).where(inArray(t.media.projectId, ids)).orderBy(asc(t.media.seq)),
    db
      .select()
      .from(t.documents)
      .where(inArray(t.documents.projectId, ids))
      .orderBy(asc(t.documents.seq)),
    db
      .select()
      .from(t.paymentPlanProjects)
      .where(inArray(t.paymentPlanProjects.projectId, ids))
      .orderBy(asc(t.paymentPlanProjects.seq)),
  ]);
  const planIds = links.map((l) => l.planId);
  const [plans, installments] = planIds.length
    ? await Promise.all([
        db
          .select()
          .from(t.paymentPlans)
          .where(inArray(t.paymentPlans.id, planIds))
          .orderBy(asc(t.paymentPlans.seq)),
        db
          .select()
          .from(t.paymentInstallments)
          .where(inArray(t.paymentInstallments.planId, planIds))
          .orderBy(asc(t.paymentInstallments.seq)),
      ])
    : [[], []];

  return new Map(
    projects.map((p) => {
      const of = <T extends { projectId: string | null }>(rows: T[]) =>
        rows.filter((r) => r.projectId === p.id);
      const units = of(configurations);
      const blocks = of(towers);
      const mine = of(links);
      const held = new Set(mine.map((l) => l.planId));
      const copy: LiveCopy = {
        project: {
          ...omit(p, 'seq', 'boundary'),
          lastVerifiedAt: iso(p.lastVerifiedAt),
          createdAt: p.createdAt.toISOString(),
          updatedAt: p.updatedAt.toISOString(),
        },
        rera: of(rera).map((r) => ({
          ...omit(r, 'seq', 'registrationCode'),
          lastSyncedAt: iso(r.lastSyncedAt),
        })),
        towers: blocks.map((r) => omit(r, 'seq', 'unitsAvailable')),
        configurations: units.map((r) => omit(r, 'seq', 'unitsAvailable')),
        floorGroups: of(floorGroups).map((r) => omit(r, 'seq')),
        projectAmenities: of(projectAmenities).map((r) => omit(r, 'seq')),
        nearby: of(nearby).map((r) => omit(r, 'seq')),
        faqs: of(faqs).map((r) => omit(r, 'seq')),
        media: of(media).map((r) => omit(r, 'seq')),
        documents: of(documents).map((r) => omit(r, 'seq')),
        paymentPlans: plans.filter((r) => held.has(r.id)).map((r) => omit(r, 'seq')),
        paymentPlanProjects: mine.map((r) => omit(r, 'seq')),
        installments: installments.filter((r) => held.has(r.planId)).map((r) => omit(r, 'seq')),
        availability: {
          configurationAvailability: counts(units),
          towerAvailability: counts(blocks),
        },
      };
      return [p.id, copy];
    }),
  );
}

export async function liveCopies(ids?: string[]): Promise<Map<string, LiveCopy>> {
  if (ids && !ids.length) return new Map();
  const { db } = getDb();
  const rows = await db
    .select()
    .from(t.projectLive)
    .where(ids ? inArray(t.projectLive.projectId, ids) : undefined);
  return new Map(rows.map((r) => [r.projectId, r.data]));
}

/** Takes the copy the site shows from the project as it is now. */
export async function keepLive(projectId: string) {
  const copy = (await readWorking([projectId])).get(projectId);
  if (!copy) return;
  const values = { data: copy, publishedAt: new Date() };
  await getDb()
    .db.insert(t.projectLive)
    .values({ projectId, ...values })
    .onConflictDoUpdate({ target: t.projectLive.projectId, set: values });
}

export async function dropLive(projectId: string) {
  await getDb().db.delete(t.projectLive).where(eq(t.projectLive.projectId, projectId));
}

/** A project marked published without a copy (seeded, or from before copies) gets one. */
export async function keepMissingCopies(): Promise<number> {
  const { db } = getDb();
  const published = await db
    .select({ id: t.projects.id })
    .from(t.projects)
    .where(eq(t.projects.publishStatus, 'published'));
  const held = await liveCopies();
  const missing = published.filter((p) => !held.has(p.id));
  for (const p of missing) await keepLive(p.id);
  return missing.length;
}

/** The parts of a project a person would recognise, and what each one holds. */
const PARTS: [string, (copy: LiveCopy) => unknown[]][] = [
  ['Basics', (c) => [fields(c, 'name', 'projectType', 'stage', 'developerId', 'blockId')]],
  [
    'Dates and size',
    (c) => [fields(c, 'launchDate', 'possessionDate', 'landAreaAcres', 'totalUnits')],
  ],
  [
    'Description',
    (c) => [fields(c, 'overview', 'highlights', 'specifications', 'seoTitle', 'seoDescription')],
  ],
  ['Details', (c) => [fields(c, 'facts')]],
  [
    'Location',
    (c) => [
      fields(
        c,
        'footprint',
        'addressText',
        'lat',
        'lng',
        'regZone',
        'sezSubtype',
        'regZoneConfidence',
        'regZoneEvidence',
      ),
    ],
  ],
  ['Photos', (c) => c.media.filter((m) => !isDocument(m))],
  ['Files', (c) => [...c.media.filter(isDocument), ...c.documents]],
  ['Units', (c) => [...c.configurations, c.availability.configurationAvailability]],
  ['Towers', (c) => [...c.towers, c.availability.towerAvailability]],
  ['Floor table', (c) => c.floorGroups],
  ['RERA', (c) => [...c.rera, fields(c, 'reraExemption' as keyof row.ProjectRow)]],
  ['Amenities', (c) => c.projectAmenities],
  ['Nearby', (c) => c.nearby],
  ['FAQs', (c) => c.faqs],
  ['Payment', (c) => [...c.paymentPlans, ...c.installments]],
  ['Charges', (c) => c.project.charges ?? []],
  ['Sources', (c) => [c.project.sources ?? []]],
  // Copies from before translations existed have none, which is the same as empty.
  ['Translations', (c) => [c.project.translations ?? {}]],
];

const isDocument = (m: row.MediaRow) => m.kind === 'brochure' || m.kind === 'price_sheet';
const fields = (c: LiveCopy, ...keys: (keyof row.ProjectRow)[]) => keys.map((k) => c.project[k]);

/**
 * The same content in any order of rows or keys reads as the same text, and an empty value the
 * same as none: copies published before a column existed do not have its key.
 */
const text = (values: unknown[]) =>
  values
    .map((v) =>
      JSON.stringify(v, (_, inner: unknown) =>
        inner && typeof inner === 'object' && !Array.isArray(inner)
          ? Object.fromEntries(
              Object.entries(inner)
                .filter(([, value]) => value !== null)
                .sort(([a], [b]) => a.localeCompare(b)),
            )
          : inner,
      ),
    )
    .sort()
    .join('\n');

/** Which parts differ between the version on the site and the one being worked on. */
export function changedParts(live: LiveCopy, working: LiveCopy): string[] {
  return PARTS.filter(([, of]) => text(of(live)) !== text(of(working))).map(([name]) => name);
}
