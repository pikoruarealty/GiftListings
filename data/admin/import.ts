/** Makes and fills projects from GujRERA's public record. Money and people are never read. */
import 'server-only';
import { eq, sql } from 'drizzle-orm';
import { InputError } from '@/lib/admin-input';
import { todayInIndia } from '@/lib/dates';
import { createGujreraAdapter } from '@/lib/rera/gujrera';
import { blockNoOf, projectTypeOf } from '@/lib/rera/draft';
import { fillingOf, type ReraRead } from '@/lib/rera/fill';
import { findNumberByCode, readUnitList } from '@/lib/rera/unit-list';
import { readDistrictList, readPlotCentre } from '@/lib/rera/district';
import { codeOf, hasGiftNumber, inGiftCity, isCode, worthChecking } from '@/lib/rera/gift';
import type { RegulatorDetails, RegulatorRecord } from '@/lib/rera/types';
import { getDb } from '../db/client';
import * as t from '../db/schema';
import { saveTower } from '../db/project-parts';
import { saveReraAreas } from '../db/rera-area';
import { idFromPageUrl } from '../inventory/check';
import { describeDraft } from './describe';
import {
  addRera,
  createProject,
  getParts,
  getProject,
  listAmenities,
  saveDeveloper,
  setAmenities,
  setDistances,
  updateProject,
} from './projects';

const db = () => getDb().db;

async function developerNamed(name: string): Promise<string> {
  const [found] = await db()
    .select({ id: t.developers.id })
    .from(t.developers)
    .where(eq(sql`lower(${t.developers.name})`, name.toLowerCase()));
  return found?.id ?? saveDeveloper(null, { name, about: null, website: null });
}

async function lookUp(input: string, knownProjectId?: string): Promise<RegulatorRecord> {
  const code = isCode(input) ? input.toUpperCase() : null;
  try {
    const number = code ? await findNumberByCode(code) : input;
    if (!number) throw new InputError(`GujRERA lists no project in Gandhinagar with code ${code}.`);
    return await createGujreraAdapter().lookupByRegistrationNumber(number, { knownProjectId });
  } catch (cause) {
    if (cause instanceof InputError) throw cause;
    // The adapter's own messages are written for this screen.
    const message =
      cause instanceof Error && cause.name === 'RegulatorError' ? cause.message : null;
    throw new InputError(message ?? 'GujRERA did not answer. Try again in a few minutes.');
  }
}

const NO_DEVELOPER = 'Not stated';

export interface FillDeps {
  read(number: string, knownProjectId?: string): Promise<ReraRead>;
  distances(projectId: string, lat: number, lng: number): Promise<void>;
}

export function fillDeps(): FillDeps {
  return {
    async read(number, knownProjectId) {
      const record = await lookUp(number, knownProjectId);
      const units = await readUnitList(
        record.externalProjectId,
        record.blocks.map((b) => b.name),
      ).catch(() => []);
      return { record, units };
    },
    distances: setDistances,
  };
}

const sameNumber = (a: string, b: string) => a.trim().toUpperCase() === b.trim().toUpperCase();

/** The registration did not say which block it is on: a person has to. */
class BlockNeeded extends InputError {}

/** The projects already holding a registration, looked up by number and by its code. */
async function heldRegistrations() {
  const rows = await db()
    .select({
      projectId: t.reraRegistrations.projectId,
      registrationNo: t.reraRegistrations.registrationNo,
    })
    .from(t.reraRegistrations);
  const byKey = new Map<string, string>();
  for (const row of rows) {
    byKey.set(row.registrationNo.toUpperCase(), row.projectId);
    const code = codeOf(row.registrationNo);
    if (code) byKey.set(code, row.projectId);
  }
  return (registrationNo: string): string | null =>
    byKey.get(registrationNo.toUpperCase()) ?? byKey.get(codeOf(registrationNo) ?? '') ?? null;
}

export async function importFromRera(
  input: string,
  givenBlockNo: number | null,
  knownProjectId?: string,
  deps: FillDeps = fillDeps(),
) {
  const read = await deps.read(input.trim(), knownProjectId);
  const { record } = read;
  const held = (await heldRegistrations())(record.registrationNumber);
  if (held) throw new InputError(`That registration is already a project: /admin/projects/${held}`);

  const blockNo = givenBlockNo ?? blockNoOf(record.address);
  if (!blockNo)
    throw new BlockNeeded('The address does not say the block. Enter the block number.');

  const complete =
    (record.constructionProgressPercent ?? 0) >= 100 &&
    !!record.completionDate &&
    record.completionDate <= todayInIndia();

  // Only what a project cannot be made without: everything else is filled like any other.
  const id = await createProject({
    name: record.projectName,
    developerId: await developerNamed(record.promoterName ?? NO_DEVELOPER),
    projectType: projectTypeOf(record.projectType),
    stage: complete ? 'ready_to_move' : 'under_construction',
    blockNo,
  });

  try {
    await register(id, record);
    await fill(id, [read], deps);
  } catch (cause) {
    // All or nothing: a half-made draft would look complete.
    await db().delete(t.projects).where(eq(t.projects.id, id));
    throw cause;
  }

  return { id, units: read.units.length };
}

/** Adds these facilities to a project's amenities, keeping what it has. True if any is new. */
async function declare(projectId: string, names: string[]) {
  if (!names.length) return false;
  const catalogue = await listAmenities();
  const found = (await getProject(projectId))!;
  const ids = new Set(found.amenities.flatMap((a) => (a.amenityId ? [a.amenityId] : [])));
  const before = ids.size;
  for (const name of names) {
    const match = catalogue.find((a) => a.name === name);
    if (match) ids.add(match.id);
  }
  if (ids.size === before) return false;
  await setAmenities(
    projectId,
    [...ids],
    found.amenities.flatMap((a) => (a.customLabel ? [a.customLabel] : [])),
  );
  return true;
}

async function register(projectId: string, record: RegulatorRecord) {
  await addRera({
    projectId,
    registrationNo: record.registrationNumber,
    registrationCode: codeOf(record.registrationNumber),
  });
}

/** Writes what the readings can add to the project, and says what that was. */
async function fill(projectId: string, reads: ReraRead[], deps: FillDeps): Promise<string[]> {
  const found = (await getProject(projectId))!;
  const { project, block, configurations } = found;
  const { towers } = await getParts(projectId);
  const filling = fillingOf(
    {
      ...project,
      blockNo: block.blockNo,
      units: configurations,
      floorGroups: found.floorGroups.length,
      towers,
    },
    reads,
  );
  const { filled } = filling;

  // Each registration's own row, from its own reading.
  let authority = false;
  for (const held of found.rera) {
    const record = reads.find((r) => sameNumber(held.registrationNo, r.record.registrationNumber));
    if (!record) continue;
    const details = (record.record.details ?? {}) as Partial<RegulatorDetails>;
    const patch = {
      approvingAuthority: held.approvingAuthority ?? details.planPassingAuthority ?? null,
      registeredOn: held.registeredOn ?? details.registeredOn ?? record.record.registeredFrom,
      declaredCompletionDate: held.declaredCompletionDate ?? record.record.completionDate,
      sourceUrl: held.sourceUrl ?? details.projectPageUrl ?? record.record.sourceUrl,
    };
    authority ||= Object.entries(patch).some(
      ([key, value]) => value && !held[key as keyof typeof patch],
    );
    await db()
      .update(t.reraRegistrations)
      .set({ ...patch, lastSyncedAt: new Date() })
      .where(eq(t.reraRegistrations.id, held.id));
  }
  if (authority) filled.push('registration details');

  if (Object.keys(filling.project).length) await updateProject(projectId, filling.project);
  if (filling.newUnits.length) {
    await db()
      .insert(t.configurations)
      .values(
        filling.newUnits.map((type, i) => ({
          ...type,
          projectId,
          offerModes: (type.unitKind === 'apartment' ? ['buy', 'rent'] : ['buy', 'lease']) as (
            'buy' | 'rent' | 'lease'
          )[],
          sort: i + 1,
        })),
      );
  }
  for (const { id, ...counts } of filling.unitCounts) {
    await db().update(t.configurations).set(counts).where(eq(t.configurations.id, id));
  }
  if (filling.floors.length) {
    await db()
      .insert(t.floorGroups)
      .values(filling.floors.map((run, i) => ({ ...run, projectId, sort: i + 1 })));
  }
  for (const { id, ...tower } of filling.towers) {
    await saveTower(projectId, id, tower);
  }
  const areas = await saveReraAreas(
    projectId,
    reads.flatMap((r) => r.units),
  );
  if (areas.types || areas.floors) filled.push('RERA areas');
  if (await declare(projectId, filling.amenities)) filled.push('amenities');

  const [developer] = await db()
    .select()
    .from(t.developers)
    .where(eq(t.developers.id, project.developerId));
  const promoter = reads.find((r) => r.record.promoterName)?.record.promoterName;
  if (developer!.name === NO_DEVELOPER && promoter) {
    await updateProject(projectId, { developerId: await developerNamed(promoter) });
    filled.push('developer');
  } else if (!developer!.website && filling.website) {
    await db()
      .update(t.developers)
      .set({ website: filling.website })
      .where(eq(t.developers.id, developer!.id));
    filled.push('developer website');
  }

  const lat = project.lat ?? filling.project.lat;
  const lng = project.lng ?? filling.project.lng;
  const measured = found.nearby.some((n) => n.category === 'metro' || n.category === 'landmark');
  if (lat != null && lng != null && !measured) {
    await deps.distances(projectId, lat, lng);
    if ((await getProject(projectId))!.nearby.length > found.nearby.length) {
      filled.push('distances');
    }
  }
  if (await describeDraft(projectId)) filled.push('overview');
  return filled;
}

/**
 * Reads every registration of a project again and fills what is empty. Nothing typed by hand is
 * changed. A number not yet on the project is added first.
 */
export async function fetchFromRera(
  projectId: string,
  input: string | null,
  deps: FillDeps = fillDeps(),
) {
  const found = await getProject(projectId);
  if (!found) throw new InputError('No such project.');
  const typed = input?.trim();
  const reads: ReraRead[] = [];

  const known = (number: string) =>
    found.rera.some(
      (r) =>
        sameNumber(r.registrationNo, number) ||
        (isCode(number) && codeOf(r.registrationNo) === number.toUpperCase()),
    );
  if (typed && !known(typed)) {
    const read = await deps.read(typed);
    const { record } = read;
    const holder = (await heldRegistrations())(record.registrationNumber);
    if (holder && holder !== projectId) {
      throw new InputError(`That registration is already a project: /admin/projects/${holder}`);
    }
    if (!holder) {
      // The likeliest slip is another project's number: its block gives it away.
      const blockNo = blockNoOf(record.address);
      if (blockNo && blockNo !== found.block.blockNo) {
        throw new InputError(
          `GujRERA puts ${record.projectName} in block ${blockNo}; this project is in block ${found.block.blockNo}. Check the number, or correct the block under Basics.`,
        );
      }
      await register(projectId, record);
    }
    reads.push(read);
  }

  const rows = (await getProject(projectId))!.rera;
  if (!rows.length) throw new InputError('Enter a registration number.');
  for (const held of rows) {
    if (reads.some((r) => sameNumber(r.record.registrationNumber, held.registrationNo))) continue;
    reads.push(await deps.read(held.registrationNo, idFromPageUrl(held.sourceUrl) ?? undefined));
  }

  const filled = await fill(projectId, reads, deps).catch((cause) => {
    if (cause instanceof InputError) throw cause;
    console.error('fill stopped', cause instanceof Error ? cause.message : cause);
    // Each part is saved as it goes, and only into empty fields: pressing again finishes it.
    throw new InputError('It stopped part way. What was filled stays: press the button again.');
  });

  return {
    names: reads.map((r) => `${r.record.projectName} by ${r.record.promoterName ?? NO_DEVELOPER}`),
    filled,
    unitsMissed: reads.some((r) => !r.units.length),
    published: found.project.publishStatus === 'published',
  };
}

export interface GiftCandidate {
  /** GujRERA's own id, which finds the project without a search. */
  projectId: string;
  regNo: string;
  name: string;
  /** The project already holding this registration. */
  heldBy: string | null;
}

/** Every registration that could be in GIFT City, from GujRERA's district list. */
export async function findGiftCandidates(): Promise<GiftCandidate[]> {
  const [rows, held] = await Promise.all([readDistrictList(), heldRegistrations()]);
  return rows.filter(worthChecking).map(({ projectId, regNo, name }) => ({
    projectId,
    regNo,
    name,
    heldBy: held(regNo),
  }));
}

export type BringInResult =
  | { status: 'added'; id: string }
  | { status: 'outside' | 'no_map' | 'needs_block' }
  | { status: 'failed'; message: string };

/**
 * One candidate of "bring in all": a draft if its plot is in GIFT City. It answers rather than
 * throws, so one project that fails does not stop the rest.
 */
export async function bringIn(
  candidate: { projectId: string; regNo: string },
  blockNo: number | null,
): Promise<BringInResult> {
  try {
    if (!hasGiftNumber(candidate.regNo)) {
      const centre = await readPlotCentre(candidate.projectId);
      if (!centre) return { status: 'no_map' };
      if (!inGiftCity(centre)) return { status: 'outside' };
    }
    const { id } = await importFromRera(candidate.regNo, blockNo, candidate.projectId);
    return { status: 'added', id };
  } catch (cause) {
    if (cause instanceof BlockNeeded) return { status: 'needs_block' };
    if (cause instanceof InputError) return { status: 'failed', message: cause.message };
    console.error(
      'bring in failed',
      candidate.regNo,
      cause instanceof Error ? cause.message : cause,
    );
    return { status: 'failed', message: 'GujRERA did not answer. Press the button again later.' };
  }
}
