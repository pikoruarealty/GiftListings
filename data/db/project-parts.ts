/**
 * A project's FAQs, towers, payment plans and added places, and the featured list: what the admin
 * reads and writes. Callers check the admin and the values first.
 */
import { and, asc, eq, inArray, notInArray } from 'drizzle-orm';
import type {
  Mode,
  NearbyCategory,
  ProjectCharge,
  ProjectSource,
  SourceCover,
  SourceKind,
} from '../types';
import type { PaymentStep } from '@/lib/payment-steps';
import { todayInIndia } from '@/lib/dates';
import { compareFloor, cutFloors, type statedFloor } from '@/lib/floors';
import { floorLevel } from '@/lib/rera/floor';
import { getDb } from './client';
import * as t from './schema';

const db = () => getDb().db;

const touch = (projectId: string) =>
  db().update(t.projects).set({ updatedAt: new Date() }).where(eq(t.projects.id, projectId));

export async function listParts(projectId: string) {
  const [faqs, towers, plans] = await Promise.all([
    db()
      .select()
      .from(t.faqs)
      .where(eq(t.faqs.projectId, projectId))
      .orderBy(asc(t.faqs.sort), asc(t.faqs.seq)),
    db()
      .select()
      .from(t.towers)
      .where(eq(t.towers.projectId, projectId))
      .orderBy(asc(t.towers.sort), asc(t.towers.seq)),
    db()
      .select({ plan: t.paymentPlans })
      .from(t.paymentPlanProjects)
      .innerJoin(t.paymentPlans, eq(t.paymentPlanProjects.planId, t.paymentPlans.id))
      .where(eq(t.paymentPlanProjects.projectId, projectId))
      .orderBy(asc(t.paymentPlans.seq)),
  ]);
  const ids = plans.map((p) => p.plan.id);
  const steps = ids.length
    ? await db()
        .select()
        .from(t.paymentInstallments)
        .where(inArray(t.paymentInstallments.planId, ids))
        .orderBy(asc(t.paymentInstallments.sort), asc(t.paymentInstallments.seq))
    : [];
  return {
    faqs,
    towers,
    plans: plans.map(({ plan }) => ({ ...plan, steps: steps.filter((s) => s.planId === plan.id) })),
  };
}

export type ProjectParts = Awaited<ReturnType<typeof listParts>>;

// ---------------------------------------------------------------- FAQs and towers (ordered)

/** `ids` with the one moved a place up or down; unchanged at the ends. */
function moved(ids: string[], id: string, step: -1 | 1): string[] {
  const from = ids.indexOf(id);
  const to = from + step;
  if (from < 0 || to < 0 || to >= ids.length) return ids;
  const next = [...ids];
  [next[from], next[to]] = [next[to]!, next[from]!];
  return next;
}

const nextSort = (rows: { sort: number }[]) => Math.max(-1, ...rows.map((r) => r.sort)) + 1;

export async function saveFaq(
  projectId: string,
  faqId: string | null,
  values: { question: string; answer: string },
) {
  if (faqId) {
    await db()
      .update(t.faqs)
      .set(values)
      .where(and(eq(t.faqs.id, faqId), eq(t.faqs.projectId, projectId)));
  } else {
    const { faqs } = await listParts(projectId);
    await db()
      .insert(t.faqs)
      .values({ ...values, projectId, sort: nextSort(faqs) });
  }
  await touch(projectId);
}

export async function deleteFaq(projectId: string, faqId: string) {
  await db()
    .delete(t.faqs)
    .where(and(eq(t.faqs.id, faqId), eq(t.faqs.projectId, projectId)));
  await touch(projectId);
}

export async function moveFaq(projectId: string, faqId: string, step: -1 | 1) {
  const { faqs } = await listParts(projectId);
  const ids = moved(
    faqs.map((f) => f.id),
    faqId,
    step,
  );
  await db().transaction(async (tx) => {
    for (const [sort, id] of ids.entries()) {
      await tx.update(t.faqs).set({ sort }).where(eq(t.faqs.id, id));
    }
  });
  await touch(projectId);
}

export type TowerValues = Pick<
  typeof t.towers.$inferInsert,
  | 'name'
  | 'floors'
  | 'unitsTotal'
  | 'unitsAvailable'
  | 'constructionStatus'
  | 'progressPct'
  | 'expectedCompletion'
>;

export async function saveTower(projectId: string, towerId: string | null, values: TowerValues) {
  if (towerId) {
    await db()
      .update(t.towers)
      .set(values)
      .where(and(eq(t.towers.id, towerId), eq(t.towers.projectId, projectId)));
  } else {
    const { towers } = await listParts(projectId);
    await db()
      .insert(t.towers)
      .values({ ...values, projectId, sort: nextSort(towers) });
  }
  await touch(projectId);
}

/** Unit types and pictures that named the tower stay, without it. */
export async function deleteTower(projectId: string, towerId: string) {
  await db().transaction(async (tx) => {
    await tx
      .update(t.configurations)
      .set({ towerId: null })
      .where(and(eq(t.configurations.towerId, towerId), eq(t.configurations.projectId, projectId)));
    await tx
      .update(t.media)
      .set({ towerId: null })
      .where(and(eq(t.media.towerId, towerId), eq(t.media.projectId, projectId)));
    await tx
      .delete(t.towers)
      .where(and(eq(t.towers.id, towerId), eq(t.towers.projectId, projectId)));
  });
  await touch(projectId);
}

export async function moveTower(projectId: string, towerId: string, step: -1 | 1) {
  const { towers } = await listParts(projectId);
  const ids = moved(
    towers.map((w) => w.id),
    towerId,
    step,
  );
  await db().transaction(async (tx) => {
    for (const [sort, id] of ids.entries()) {
      await tx.update(t.towers).set({ sort }).where(eq(t.towers.id, id));
    }
  });
  await touch(projectId);
}

// ---------------------------------------------------------------- payment plans

export type PlanValues = Pick<
  typeof t.paymentPlans.$inferInsert,
  'name' | 'planType' | 'asOf' | 'source' | 'notes'
>;

/** A plan and its steps, replaced together. A new plan belongs to this project alone. */
export async function savePlan(
  projectId: string,
  planId: string | null,
  values: PlanValues,
  steps: PaymentStep[],
): Promise<boolean> {
  const saved = await db().transaction(async (tx) => {
    let id = planId;
    if (id) {
      const [link] = await tx
        .select()
        .from(t.paymentPlanProjects)
        .where(
          and(eq(t.paymentPlanProjects.planId, id), eq(t.paymentPlanProjects.projectId, projectId)),
        );
      if (!link) return false;
      await tx.update(t.paymentPlans).set(values).where(eq(t.paymentPlans.id, id));
      await tx.delete(t.paymentInstallments).where(eq(t.paymentInstallments.planId, id));
    } else {
      const [row] = await tx
        .insert(t.paymentPlans)
        .values(values)
        .returning({ id: t.paymentPlans.id });
      id = row!.id;
      await tx.insert(t.paymentPlanProjects).values({ planId: id, projectId });
    }
    await tx
      .insert(t.paymentInstallments)
      .values(steps.map((step, sort) => ({ ...step, planId: id, sort })));
    return true;
  });
  if (saved) await touch(projectId);
  return saved;
}

/** Takes the plan off this project, and removes it when no other project holds it. */
export async function deletePlan(projectId: string, planId: string) {
  await db().transaction(async (tx) => {
    const unlinked = await tx
      .delete(t.paymentPlanProjects)
      .where(
        and(
          eq(t.paymentPlanProjects.planId, planId),
          eq(t.paymentPlanProjects.projectId, projectId),
        ),
      )
      .returning();
    if (!unlinked.length) return;
    const others = await tx
      .select()
      .from(t.paymentPlanProjects)
      .where(eq(t.paymentPlanProjects.planId, planId));
    if (!others.length) await tx.delete(t.paymentPlans).where(eq(t.paymentPlans.id, planId));
  });
  await touch(projectId);
}

// ---------------------------------------------------------------- where the details came from

const sourcesOf = async (projectId: string) =>
  (
    await db()
      .select({ sources: t.projects.sources })
      .from(t.projects)
      .where(eq(t.projects.id, projectId))
  )[0]?.sources ?? [];

const setSources = (projectId: string, sources: ProjectSource[]) =>
  db()
    .update(t.projects)
    .set({ sources, updatedAt: new Date() })
    .where(eq(t.projects.id, projectId));

/** Notes that a source was used today: one entry per kind, keeping what it was already used for. */
export async function recordSource(
  projectId: string,
  kind: SourceKind,
  covers: SourceCover[],
  url: string | null = null,
) {
  const held = await sourcesOf(projectId);
  const old = held.find((s) => s.kind === kind);
  await setSources(projectId, [
    ...held.filter((s) => s.kind !== kind),
    {
      kind,
      covers: [...new Set([...(old?.covers ?? []), ...covers])],
      asOf: todayInIndia(),
      url: url ?? old?.url ?? null,
    },
  ]);
}

export async function hasSource(projectId: string, kind: SourceKind) {
  return (await sourcesOf(projectId)).some((s) => s.kind === kind);
}

/** Adds or changes the entry of one kind, as typed in the admin. */
export async function saveSource(projectId: string, source: ProjectSource, was: SourceKind | null) {
  const held = await sourcesOf(projectId);
  await setSources(projectId, [
    ...held.filter((s) => s.kind !== source.kind && s.kind !== was),
    source,
  ]);
}

export async function deleteSource(projectId: string, kind: string) {
  const held = await sourcesOf(projectId);
  await setSources(
    projectId,
    held.filter((s) => s.kind !== kind),
  );
}

// ---------------------------------------------------------------- developer charges

const chargesOf = async (projectId: string) =>
  (
    await db()
      .select({ charges: t.projects.charges })
      .from(t.projects)
      .where(eq(t.projects.id, projectId))
  )[0]?.charges ?? [];

const setCharges = (projectId: string, charges: ProjectCharge[]) =>
  db()
    .update(t.projects)
    .set({ charges, updatedAt: new Date() })
    .where(eq(t.projects.id, projectId));

export async function saveCharge(projectId: string, charge: ProjectCharge) {
  const held = await chargesOf(projectId);
  await setCharges(
    projectId,
    held.some((c) => c.id === charge.id)
      ? held.map((c) => (c.id === charge.id ? charge : c))
      : [...held, charge],
  );
}

export async function deleteCharge(projectId: string, chargeId: string) {
  const held = await chargesOf(projectId);
  await setCharges(
    projectId,
    held.filter((c) => c.id !== chargeId),
  );
}

// ---------------------------------------------------------------- places added by hand

/** Metro and landmark are measured automatically and never edited. */
export const AUTOMATIC_PLACES: NearbyCategory[] = ['metro', 'landmark'];

export async function listAddedPlaces(projectId: string) {
  return db()
    .select()
    .from(t.nearbyPlaces)
    .where(
      and(
        eq(t.nearbyPlaces.projectId, projectId),
        notInArray(t.nearbyPlaces.category, AUTOMATIC_PLACES),
      ),
    )
    .orderBy(asc(t.nearbyPlaces.distanceKm));
}

export async function addPlace(
  projectId: string,
  place: {
    name: string;
    category: NearbyCategory;
    lat: number;
    lng: number;
    distanceKm: number;
    travelTimeMin: number;
  },
) {
  await db()
    .insert(t.nearbyPlaces)
    .values({ ...place, projectId, distanceSource: 'openstreetmap', measuredOn: todayInIndia() });
  await touch(projectId);
}

export async function setPlaceJourney(id: string, distanceKm: number, travelTimeMin: number) {
  await db()
    .update(t.nearbyPlaces)
    .set({ distanceKm, travelTimeMin, distanceSource: 'openstreetmap', measuredOn: todayInIndia() })
    .where(eq(t.nearbyPlaces.id, id));
}

export async function removePlace(projectId: string, placeId: string) {
  await db()
    .delete(t.nearbyPlaces)
    .where(
      and(
        eq(t.nearbyPlaces.id, placeId),
        eq(t.nearbyPlaces.projectId, projectId),
        notInArray(t.nearbyPlaces.category, AUTOMATIC_PLACES),
      ),
    );
  await touch(projectId);
}

// ---------------------------------------------------------------- featured on the Home page

export async function listFeaturedSlots() {
  return db()
    .select()
    .from(t.featuredSlots)
    .orderBy(asc(t.featuredSlots.sort), asc(t.featuredSlots.seq));
}

/**
 * The featured projects of one side, in this order. A slot for "both" sides (sample data only)
 * is kept for the other side.
 */
export async function setFeatured(mode: Mode, projectIds: string[]) {
  const other: Mode = mode === 'residential' ? 'commercial' : 'residential';
  await db().transaction(async (tx) => {
    await tx
      .update(t.featuredSlots)
      .set({ segment: other })
      .where(eq(t.featuredSlots.segment, 'both'));
    await tx.delete(t.featuredSlots).where(eq(t.featuredSlots.segment, mode));
    if (projectIds.length) {
      await tx
        .insert(t.featuredSlots)
        .values(projectIds.map((projectId, sort) => ({ projectId, segment: mode, sort })));
    }
  });
}

// ---------------------------------------------------------------- floor table

export type FloorValues = Omit<
  typeof t.floorGroups.$inferInsert,
  'id' | 'seq' | 'projectId' | 'sort'
>;

const floorsOf = (projectId: string) =>
  db()
    .select()
    .from(t.floorGroups)
    .where(eq(t.floorGroups.projectId, projectId))
    .orderBy(asc(t.floorGroups.sort), asc(t.floorGroups.seq));

/** The table reads from the bottom of the building up, whatever order it was typed in. */
async function orderFloors(projectId: string) {
  const rows = await floorsOf(projectId);
  rows.sort((a, b) => floorLevel(a.floorFrom) - floorLevel(b.floorFrom));
  for (const [i, row] of rows.entries()) {
    if (row.sort !== i + 1) {
      await db()
        .update(t.floorGroups)
        .set({ sort: i + 1 })
        .where(eq(t.floorGroups.id, row.id));
    }
  }
  await touch(projectId);
}

export async function saveFloor(projectId: string, floorId: string | null, values: FloorValues) {
  if (floorId) {
    const [was] = await db().select().from(t.floorGroups).where(eq(t.floorGroups.id, floorId));
    const stands = (
      [
        'unitKind',
        'floorFrom',
        'floorTo',
        'unitsPerFloor',
        'carpetMinSqft',
        'carpetMaxSqft',
      ] as const
    ).some((key) => was && was[key] !== (values[key] ?? null));
    await db()
      .update(t.floorGroups)
      .set(stands ? { ...values, reraArea: null } : values)
      .where(and(eq(t.floorGroups.id, floorId), eq(t.floorGroups.projectId, projectId)));
  } else {
    await db()
      .insert(t.floorGroups)
      .values({ ...values, projectId });
  }
  await orderFloors(projectId);
}

export async function deleteFloor(projectId: string, floorId: string) {
  await db()
    .delete(t.floorGroups)
    .where(and(eq(t.floorGroups.id, floorId), eq(t.floorGroups.projectId, projectId)));
  await touch(projectId);
}

export type FloorStated = ReturnType<typeof statedFloor>;

/**
 * Takes what a brochure states into the table. A row that reaches past the floors stated is cut,
 * and keeps what it said on the rest. Returns how many of them were taken.
 */
export async function copyFloors(
  projectId: string,
  picked: FloorStated[],
  labels: string[],
): Promise<number> {
  let copied = 0;
  for (const read of picked) {
    const { rows, canCopy } = compareFloor(read, await floorsOf(projectId));
    if (!canCopy) continue;
    const { parts, gaps } = cutFloors(read, rows, labels);
    const added: (typeof t.floorGroups.$inferInsert)[] = rows.length
      ? gaps.map((gap) => ({ ...read, ...gap, projectId }))
      : [{ ...read, projectId }];
    for (const { row, floorFrom, floorTo, rest } of parts) {
      const { id, seq, ...was } = row;
      void seq;
      added.push(...rest.map((run) => ({ ...was, ...run })));
      const recounted = read.unitsPerFloor != null && read.unitsPerFloor !== row.unitsPerFloor;
      await db()
        .update(t.floorGroups)
        .set({
          floorFrom,
          floorTo,
          ...(read.floorSqft
            ? { floorSqft: read.floorSqft, floorAreaBasis: read.floorAreaBasis }
            : {}),
          // Sizes of the units as they were counted before would add up to the wrong floor.
          ...(recounted
            ? {
                unitsPerFloor: read.unitsPerFloor,
                carpetMinSqft: null,
                carpetMaxSqft: null,
                reraArea: null,
              }
            : {}),
        })
        .where(eq(t.floorGroups.id, id));
    }
    if (added.length) await db().insert(t.floorGroups).values(added);
    copied += 1;
  }
  if (copied) await orderFloors(projectId);
  return copied;
}
