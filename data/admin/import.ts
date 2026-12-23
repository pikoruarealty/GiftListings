/** Makes a draft project from GujRERA's public record. Money and people are never read. */
import 'server-only';
import { eq, like, or, sql } from 'drizzle-orm';
import { InputError } from '@/lib/admin-input';
import { createGujreraAdapter, boundaryCentre } from '@/lib/rera/gujrera';
import { acresOf, blockNoOf, floorRunsOf, projectTypeOf, unitTypesOf } from '@/lib/rera/draft';
import { findNumberByCode, readUnitList, type ListedUnit } from '@/lib/rera/unit-list';
import type { ProjectType } from '../types';
import type { RegulatorRecord } from '@/lib/rera/types';
import { getDb } from '../db/client';
import * as t from '../db/schema';
import { createProject, saveDeveloper, setMetro } from './projects';

const db = () => getDb().db;

async function developerNamed(name: string): Promise<string> {
  const [found] = await db()
    .select({ id: t.developers.id })
    .from(t.developers)
    .where(eq(sql`lower(${t.developers.name})`, name.toLowerCase()));
  return found?.id ?? saveDeveloper(null, { name, about: null, website: null });
}

async function lookUp(input: string): Promise<RegulatorRecord> {
  const code = /^[A-Z]{2,3}\d{5,6}$/i.test(input) ? input.toUpperCase() : null;
  try {
    const number = code ? await findNumberByCode(code) : input;
    if (!number) throw new InputError(`GujRERA lists no project in Gandhinagar with code ${code}.`);
    return await createGujreraAdapter().lookupByRegistrationNumber(number);
  } catch (cause) {
    if (cause instanceof InputError) throw cause;
    // The adapter's own messages are written for this screen.
    const message =
      cause instanceof Error && cause.name === 'RegulatorError' ? cause.message : null;
    throw new InputError(message ?? 'GujRERA did not answer. Try again in a few minutes.');
  }
}

export async function importFromRera(input: string, givenBlockNo: number | null) {
  const record = await lookUp(input.trim());
  const code = /\/([A-Z]{2,3}\d{5,6})\//.exec(`${record.registrationNumber}/`)?.[1] ?? null;
  const [held] = await db()
    .select({ id: t.reraRegistrations.projectId })
    .from(t.reraRegistrations)
    .where(
      or(
        eq(t.reraRegistrations.registrationNo, record.registrationNumber),
        // The rest of a number differs between sources: the code is what identifies it.
        ...(code ? [like(t.reraRegistrations.registrationNo, `%/${code}/%`)] : []),
      ),
    );
  if (held)
    throw new InputError(`That registration is already a project: /admin/projects/${held.id}`);

  const blockNo = givenBlockNo ?? blockNoOf(record.address);
  if (!blockNo) throw new InputError('The address does not say the block. Enter the block number.');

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
  });

  try {
    await fill(id, record, units, details, code, projectType);
  } catch (cause) {
    // All or nothing: a half-made draft would look complete.
    await db().delete(t.projects).where(eq(t.projects.id, id));
    throw cause;
  }
  if (centre) await setMetro(id, centre.lat, centre.lng);

  return { id, units: units.length };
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
