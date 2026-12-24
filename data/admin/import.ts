/** Makes a draft project from GujRERA's public record. Money and people are never read. */
import 'server-only';
import { eq, sql } from 'drizzle-orm';
import { InputError } from '@/lib/admin-input';
import { createGujreraAdapter, boundaryCentre } from '@/lib/rera/gujrera';
import {
  acresOf,
  amenitiesOf,
  blockNoOf,
  factsOf,
  floorRunsOf,
  projectTypeOf,
  unitTypesOf,
} from '@/lib/rera/draft';
import { findNumberByCode, readUnitList, type ListedUnit } from '@/lib/rera/unit-list';
import { readDistrictList, readPlotCentre } from '@/lib/rera/district';
import { codeOf, hasGiftNumber, inGiftCity, isCode, worthChecking } from '@/lib/rera/gift';
import type { ProjectType } from '../types';
import type { RegulatorRecord } from '@/lib/rera/types';
import { getDb } from '../db/client';
import * as t from '../db/schema';
import { describeDraft } from './describe';
import {
  createProject,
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
) {
  const record = await lookUp(input.trim(), knownProjectId);
  const code = codeOf(record.registrationNumber);
  const held = (await heldRegistrations())(record.registrationNumber);
  if (held) throw new InputError(`That registration is already a project: /admin/projects/${held}`);

  const blockNo = givenBlockNo ?? blockNoOf(record.address);
  if (!blockNo)
    throw new BlockNeeded('The address does not say the block. Enter the block number.');

  const projectType = projectTypeOf(record.projectType);
  const units = await readUnitList(
    record.externalProjectId,
    record.blocks.map((b) => b.name),
  ).catch(() => []);
  const details = (record.details ?? {}) as Details;
  const boundary = details.boundary?.length ? details.boundary : null;
  const centre = boundary ? boundaryCentre(boundary) : null;
  const complete =
    (record.constructionProgressPercent ?? 0) >= 100 &&
    !!record.completionDate &&
    record.completionDate <= new Date().toISOString().slice(0, 10);

  const id = await createProject({
    name: record.projectName,
    developerId: await developerNamed(record.promoterName ?? 'Not stated'),
    projectType,
    stage: complete ? 'ready_to_move' : 'under_construction',
    blockNo,
    addressText: record.address,
    lat: centre?.lat ?? null,
    lng: centre?.lng ?? null,
    boundary,
    // By the block, so marked "likely" until someone checks it on the master plan.
    regZone: blockNo >= 30 ? 'dta' : 'sez',
    regZoneConfidence: 'likely',
    regZoneEvidence: 'From the block number (GIFTCL master plan).',
    possessionDate: record.completionDate,
    totalUnits: record.totalUnits,
    landAreaAcres: acresOf(record.landAreaSqm),
    facts: factsOf(record, projectType),
  });

  try {
    await fill(id, record, units, details, code, projectType);
    await declare(id, amenitiesOf(record));
  } catch (cause) {
    // All or nothing: a half-made draft would look complete.
    await db().delete(t.projects).where(eq(t.projects.id, id));
    throw cause;
  }
  if (centre) await setDistances(id, centre.lat, centre.lng);
  await describeDraft(id);

  return { id, units: units.length };
}

/** Adds these facilities to a project's amenities, keeping what it has. */
async function declare(projectId: string, names: string[]) {
  if (!names.length) return;
  const catalogue = await listAmenities();
  const found = (await getProject(projectId))!;
  const ids = new Set(found.amenities.flatMap((a) => (a.amenityId ? [a.amenityId] : [])));
  for (const name of names) {
    const match = catalogue.find((a) => a.name === name);
    if (match) ids.add(match.id);
  }
  await setAmenities(
    projectId,
    [...ids],
    found.amenities.flatMap((a) => (a.customLabel ? [a.customLabel] : [])),
  );
}

/**
 * Reads a project's registrations again: fills the building facts, dates and declared
 * facilities that are empty. Units, text and anything typed by hand are left alone.
 */
export async function refreshFromRera(projectId: string) {
  const found = await getProject(projectId);
  if (!found?.rera.length) throw new InputError('This project has no RERA registration.');
  const { project } = found;
  let facts = {};
  const amenities: string[] = [];
  let possessionDate = project.possessionDate;
  let boundary = project.boundary;
  let totalUnits = 0;
  for (const held of found.rera) {
    const record = await lookUp(held.registrationNo);
    facts = { ...factsOf(record, project.projectType), ...facts };
    amenities.push(...amenitiesOf(record));
    possessionDate ??= record.completionDate;
    const drawn = (record.details as Details | undefined)?.boundary;
    if (drawn?.length) boundary ??= drawn;
    totalUnits += record.totalUnits ?? 0;
    await db()
      .update(t.reraRegistrations)
      .set({ lastSyncedAt: new Date() })
      .where(eq(t.reraRegistrations.id, held.id));
  }
  await updateProject(projectId, {
    facts: { ...facts, ...project.facts },
    possessionDate,
    boundary,
    totalUnits: project.totalUnits ?? (totalUnits || null),
  });
  await declare(projectId, amenities);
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

interface Details {
  boundary?: { lat: number; lng: number }[];
  registeredOn?: string;
  planPassingAuthority?: string;
  projectPageUrl?: string;
}

/** The registration, unit types and floor table of a new draft. */
async function fill(
  id: string,
  record: RegulatorRecord,
  units: ListedUnit[],
  details: Details,
  code: string | null,
  projectType: ProjectType,
) {
  await db()
    .insert(t.reraRegistrations)
    .values({
      projectId: id,
      registrationNo: record.registrationNumber,
      registrationCode: code,
      approvingAuthority: details.planPassingAuthority ?? null,
      registeredOn: details.registeredOn ?? record.registeredFrom,
      declaredCompletionDate: record.completionDate,
      sourceUrl: details.projectPageUrl ?? record.sourceUrl,
      lastSyncedAt: new Date(),
    });

  const types = unitTypesOf(units, projectType);
  if (types.length) {
    await db()
      .insert(t.configurations)
      .values(
        types.map((type, i) => ({
          ...type,
          projectId: id,
          offerModes: (type.unitKind === 'apartment' ? ['buy', 'rent'] : ['buy', 'lease']) as (
            'buy' | 'rent' | 'lease'
          )[],
          sort: i + 1,
        })),
      );
  }
  const floors = floorRunsOf(units, projectType);
  if (floors.length) {
    await db()
      .insert(t.floorGroups)
      .values(floors.map((run, i) => ({ ...run, projectId: id, sort: i + 1 })));
  }
}
