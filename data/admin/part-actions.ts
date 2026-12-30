'use server';

/** The admin forms for a project's FAQs, towers, payment plans and places, and the Home page. */
import { InputError, date, int, need, num, oneOf, text, ticked } from '@/lib/admin-input';
import { SEARCH_AREA } from '@/lib/config/maps';
import { floorLabel } from '@/lib/floors';
import { floorLevel } from '@/lib/rera/floor';
import { searchPlaces } from '@/lib/geo/places';
import { readSteps } from '@/lib/payment-steps';
import { todayInIndia } from '@/lib/dates';
import { SOURCE_COVERS, SOURCE_KINDS } from '@/lib/rules/sources';
import { isProjectInMode } from '@/lib/rules/mode';
import { bannedWord } from '@/lib/rules/wording';
import { requireAdmin } from '../auth/session';
import * as t from '../db/schema';
import * as parts from '../db/project-parts';
import type { Mode, PlaceSuggestion, SourceKind } from '../types';
import { act, type ActionState } from './act';
import { driveTo } from './places';
import { getProject, listProjects } from './projects';
import { copyReadFloors } from './reading';

/** FAQs and plan notes may not say what the site never publishes. */
function checkWording(...texts: (string | null)[]) {
  const word = bannedWord(...texts);
  if (word) throw new InputError(`Take out "${word}": the site never says it.`);
}

const FLOOR_BASES = ['carpet', 'built_up', 'super_built_up', 'not_stated'] as const;

const step = (direction: unknown): -1 | 1 => (direction === -1 ? -1 : 1);

export async function saveFaqAction(
  projectId: string,
  faqId: string | null,
  _: ActionState,
  form: FormData,
) {
  return act(async () => {
    const question = need(form, 'question', 'Question', 200);
    const answer = need(form, 'answer', 'Answer', 1000);
    // A question may name a claim in order to answer it ("Is it freehold?"); the answer may not.
    checkWording(answer);
    await parts.saveFaq(projectId, faqId, { question, answer });
  });
}

export async function deleteFaqAction(projectId: string, faqId: string) {
  return act(() => parts.deleteFaq(projectId, faqId));
}

export async function moveFaqAction(projectId: string, faqId: string, direction: -1 | 1) {
  return act(() => parts.moveFaq(projectId, faqId, step(direction)));
}

export async function saveTowerAction(
  projectId: string,
  towerId: string | null,
  _: ActionState,
  form: FormData,
) {
  return act(async () => {
    const unitsTotal = int(form, 'unitsTotal', 'Units in total');
    const unitsAvailable = int(form, 'unitsAvailable', 'Units available');
    if (unitsTotal != null && unitsAvailable != null && unitsAvailable > unitsTotal) {
      throw new InputError('More units are available than the tower has.');
    }
    const progressPct = num(form, 'progressPct', 'Progress');
    if (progressPct != null && progressPct > 100) {
      throw new InputError('Progress is a percentage, up to 100.');
    }
    await parts.saveTower(projectId, towerId, {
      name: need(form, 'name', 'Name', 60),
      floors: int(form, 'floors', 'Floors'),
      unitsTotal,
      unitsAvailable,
      constructionStatus: oneOf(
        form,
        'constructionStatus',
        t.constructionStatus.enumValues,
        'status',
      ),
      progressPct,
      expectedCompletion: date(form, 'expectedCompletion', 'Expected date'),
    });
  });
}

export async function deleteTowerAction(projectId: string, towerId: string) {
  return act(() => parts.deleteTower(projectId, towerId));
}

export async function moveTowerAction(projectId: string, towerId: string, direction: -1 | 1) {
  return act(() => parts.moveTower(projectId, towerId, step(direction)));
}

export async function savePlanAction(
  projectId: string,
  planId: string | null,
  _: ActionState,
  form: FormData,
) {
  return act(async () => {
    const column = (name: string) => form.getAll(name).map(String);
    const read = readSteps(column('percent'), column('milestone'), column('note'));
    if ('error' in read) throw new InputError(read.error);
    const values = {
      name: need(form, 'name', 'Name', 120),
      planType: oneOf(form, 'planType', t.planType.enumValues, 'plan type'),
      asOf: date(form, 'asOf', '"As of" date'),
      source: text(form, 'source', 160),
      notes: text(form, 'notes', 500),
    };
    checkWording(
      values.name,
      values.source,
      values.notes,
      ...read.steps.flatMap((s) => [s.milestone, s.dueNote]),
    );
    if (!(await parts.savePlan(projectId, planId, values, read.steps))) {
      throw new InputError('That plan is not on this project.');
    }
  });
}

export async function deletePlanAction(projectId: string, planId: string) {
  return act(() => parts.deletePlan(projectId, planId));
}

export async function searchPlacesAdminAction(query: string): Promise<PlaceSuggestion[] | null> {
  await requireAdmin();
  const asked = String(query).trim().slice(0, 80);
  return asked.length < 3 ? [] : searchPlaces(asked);
}

/** The categories a person can add; metro and landmark are measured automatically. */
const ADDABLE = t.nearbyCategory.enumValues.filter((c) => !parts.AUTOMATIC_PLACES.includes(c));

export async function addPlaceAction(projectId: string, _: ActionState, form: FormData) {
  return act(async () => {
    const name = need(form, 'placeName', 'A place from the search', 120);
    const lat = num(form, 'placeLat', 'Latitude');
    const lng = num(form, 'placeLng', 'Longitude');
    const { west, south, east, north } = SEARCH_AREA;
    if (lat == null || lng == null || lat < south || lat > north || lng < west || lng > east) {
      throw new InputError('Choose a place from the search.');
    }
    const category = oneOf(form, 'category', ADDABLE, 'kind of place');
    const found = await getProject(projectId);
    if (!found) throw new InputError('No such project.');
    const from = found.project;
    if (from.lat == null || from.lng == null) {
      throw new InputError('Set the map position under Location first.');
    }
    if (found.nearby.some((n) => n.name.toLowerCase() === name.toLowerCase())) {
      throw new InputError(`${name} is already listed.`);
    }
    const journey = await driveTo({ lat: from.lat, lng: from.lng }, { lat, lng });
    if (journey === 'no-router') {
      throw new InputError('The road router did not answer. Try again in a minute.');
    }
    if (journey === 'no-road') throw new InputError('There is no road route to that place.');
    await parts.addPlace(projectId, {
      name,
      category,
      lat,
      lng,
      distanceKm: journey.distanceKm,
      travelTimeMin: journey.minutes,
    });
    return `Added: ${journey.distanceKm} km, about ${journey.minutes} min by car.`;
  });
}

export async function removePlaceAction(projectId: string, placeId: string) {
  return act(() => parts.removePlace(projectId, placeId));
}

export async function setFeaturedAction(mode: Mode, projectIds: string[]) {
  return act(async () => {
    if (mode !== 'residential' && mode !== 'commercial') throw new InputError('Pick a side.');
    const eligible = new Set(
      (await listProjects())
        .filter((p) => p.status === 'published' && isProjectInMode(p.type, mode))
        .map((p) => p.id),
    );
    const ids = [...new Set(projectIds)];
    if (ids.some((id) => !eligible.has(id))) {
      throw new InputError(`Only published ${mode} projects can be featured. Reload the page.`);
    }
    await parts.setFeatured(mode, ids);
  });
}

export async function saveChargeAction(
  projectId: string,
  chargeId: string | null,
  _: ActionState,
  form: FormData,
) {
  return act(async () => {
    await parts.saveCharge(projectId, {
      id: chargeId ?? crypto.randomUUID(),
      label: need(form, 'label', 'Charge', 80),
      basis: oneOf(form, 'basis', ['sqft', 'fixed', 'percent'] as const, 'way it is charged'),
      amount: num(form, 'amount', 'Amount'),
      tax: oneOf(form, 'tax', ['unit', 'service', 'none'] as const, 'GST treatment'),
      inAgreement: form.get('inAgreement') === 'on',
    });
  });
}

export async function deleteChargeAction(projectId: string, chargeId: string) {
  return act(() => parts.deleteCharge(projectId, chargeId));
}

export async function saveSourceAction(
  projectId: string,
  was: SourceKind | null,
  _: ActionState,
  form: FormData,
) {
  return act(async () => {
    const kind = oneOf(form, 'kind', SOURCE_KINDS, 'source');
    const covers = SOURCE_COVERS.filter((c) => form.get(`cover-${c}`) === 'on');
    if (!covers.length) throw new InputError('Tick what it was used for.');
    const asOf = date(form, 'asOf', 'Date');
    if (!asOf) throw new InputError('The date is needed.');
    if (asOf > todayInIndia()) throw new InputError('The date cannot be in the future.');
    const url = text(form, 'url', 300);
    if (url && !/^https:\/\//.test(url)) throw new InputError('The address starts with https://.');
    await parts.saveSource(projectId, { kind, covers, asOf, url }, was);
  });
}

export async function deleteSourceAction(projectId: string, kind: string) {
  return act(() => parts.deleteSource(projectId, kind));
}

export async function saveFloorAction(
  projectId: string,
  floorId: string | null,
  _: ActionState,
  form: FormData,
) {
  return act(async () => {
    const floor = (name: string, label: string) => {
      const value = floorLabel(need(form, name, label, 20));
      if (!value) throw new InputError(`${label}: a floor number, "12A", "GF" or "B1".`);
      return value;
    };
    const floorFrom = floor('floorFrom', 'From floor');
    const floorTo = floor('floorTo', 'To floor');
    if (floorLevel(floorFrom) > floorLevel(floorTo)) {
      throw new InputError('"From floor" is above "To floor".');
    }
    const unitsPerFloor = int(form, 'unitsPerFloor', 'Units a floor') || null;
    const carpetMinSqft = num(form, 'carpetMinSqft', 'Smallest carpet area') || null;
    const carpetMaxSqft = num(form, 'carpetMaxSqft', 'Largest carpet area') || carpetMinSqft;
    if (carpetMinSqft == null && carpetMaxSqft != null) {
      throw new InputError('Give the smallest carpet area too.');
    }
    if (carpetMinSqft != null && carpetMaxSqft! < carpetMinSqft) {
      throw new InputError('The largest carpet area is under the smallest.');
    }
    const floorSqft = num(form, 'floorSqft', 'Whole floor') || null;
    const answer = text(form, 'partAnswer');
    const partAnswer =
      answer === 'agrees' || answer === 'refused' ? answer : (null as null | 'agrees' | 'refused');
    const partAnsweredOn = date(form, 'partAnsweredOn', 'Date of the answer');
    if (partAnswer && !partAnsweredOn) {
      throw new InputError('Give the day the owner answered.');
    }
    await parts.saveFloor(projectId, floorId, {
      floorFrom,
      floorTo,
      unitKind: oneOf(form, 'unitKind', t.unitKind.enumValues, 'use'),
      unitsPerFloor,
      carpetMinSqft,
      carpetMaxSqft,
      floorSqft,
      floorAreaBasis: floorSqft ? oneOf(form, 'floorAreaBasis', FLOOR_BASES, 'kind of area') : null,
      partAnswer,
      partMinSqft:
        partAnswer === 'agrees' ? num(form, 'partMinSqft', 'Smallest part') || null : null,
      partAnsweredOn: partAnswer ? partAnsweredOn : null,
      floorPlanMediaId: text(form, 'floorPlanMediaId'),
    });
  });
}

export async function deleteFloorAction(projectId: string, floorId: string) {
  return act(() => parts.deleteFloor(projectId, floorId));
}

export async function copyFloorsAction(projectId: string, _: ActionState, form: FormData) {
  return act(async () => {
    const copied = await copyReadFloors(projectId, ticked(form, 'floor-').map(Number));
    return copied
      ? `Copied ${copied}. Publish the project to show them.`
      : 'Nothing copied. The table is as it was.';
  });
}
