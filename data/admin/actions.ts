'use server';

/** One action per admin form. Each checks the admin first: a page is not a guard. */
import { redirect } from 'next/navigation';
import {
  date,
  InputError,
  int,
  lines,
  need,
  num,
  oneOf,
  parseSpecifications,
  text,
  ticked,
} from '@/lib/admin-input';
import { HOME_CHOICES } from '@/lib/units/names';
import { readingAvailable } from '@/lib/ai/brochure-reading';
import { cleanFacts, factsFor } from '@/lib/config/project-facts';
import { codeOf } from '@/lib/rera/gift';
import { MAX_UPLOAD_BYTES, savePicture, savePrivatePdf } from '@/lib/uploads';
import { requireAdmin } from '../auth/session';
import { act, type ActionState } from './act';
import type { ProjectType } from '../types';
import { recordSource } from '../db/project-parts';
import * as t from '../db/schema';
import { picturesFromPages, removeBrochurePages } from './brochure';
import { bringIn, fetchFromRera, findGiftCandidates, importFromRera } from './import';
import type { BringInResult, GiftCandidate } from './import';
import { rerouteAddedPlaces } from './places';
import * as store from './projects';
import { nameHomes, setHomes } from './names';
import { applyReading, readIntoSuggestion, startHomeReading } from './reading';

export type { ActionState };

const TYPES = t.projectType.enumValues;
const STAGES = t.stage.enumValues;

function basics(form: FormData) {
  return {
    name: need(form, 'name', 'Name', 120),
    developerId: need(form, 'developerId', 'Developer'),
    projectType: oneOf(form, 'projectType', TYPES, 'project type'),
    stage: oneOf(form, 'stage', STAGES, 'stage'),
  };
}

function blockNo(form: FormData): number {
  const value = int(form, 'blockNo', 'Block number');
  if (value == null) throw new InputError('Block number is needed.');
  return value;
}

export async function createProjectAction(_: ActionState, form: FormData) {
  let next = '';
  const result = await act(async () => {
    const brochure = await brochureIn(form);
    const id = await store.createProject({ ...basics(form), blockNo: blockNo(form) });
    next = await withBrochure(id, brochure);
  });
  return result.error ? result : { ...result, next };
}

export async function saveBasicsAction(id: string, _: ActionState, form: FormData) {
  return act(async () => {
    await store.updateProject(id, {
      ...basics(form),
      blockId: await store.ensureBlock(blockNo(form)),
      launchDate: date(form, 'launchDate', 'Launch date'),
      possessionDate: date(form, 'possessionDate', 'Possession date'),
      totalUnits: int(form, 'totalUnits', 'Total units'),
      landAreaAcres: num(form, 'landAreaAcres', 'Land area'),
    });
  });
}

export async function saveFactsAction(
  id: string,
  type: ProjectType,
  _: ActionState,
  form: FormData,
) {
  return act(async () => {
    const typed = Object.fromEntries(
      factsFor(type).map((f) => [f.key, text(form, `fact-${f.key}`, 80)]),
    );
    await store.updateProject(id, { facts: cleanFacts(typed, type) });
  });
}

export async function fetchReraAction(id: string, _: ActionState, form: FormData) {
  return act(async () => {
    const number = need(form, 'registrationNo', 'Registration number', 200);
    const { names, filled, unitsMissed, published } = await fetchFromRera(id, number);
    return [
      `Read ${names.join('; ')} from GujRERA.`,
      filled.length ? `Filled: ${filled.join(', ')}.` : 'Nothing it gives was empty.',
      unitsMissed ? 'A unit list could not be read: try again later.' : '',
      filled.length && published ? 'The site shows them after "Publish changes".' : '',
    ]
      .filter(Boolean)
      .join(' ');
  });
}

export async function saveTextAction(id: string, _: ActionState, form: FormData) {
  return act(async () => {
    await store.updateProject(id, {
      overview: text(form, 'overview', 2000) ?? '',
      highlights: lines(form, 'highlights').slice(0, 12),
      specifications: parseSpecifications(String(form.get('specifications') ?? '')),
      seoTitle: text(form, 'seoTitle', 70),
      seoDescription: text(form, 'seoDescription', 170),
    });
  });
}

export async function saveLocationAction(id: string, _: ActionState, form: FormData) {
  return act(async () => {
    const lat = num(form, 'lat', 'Latitude');
    const lng = num(form, 'lng', 'Longitude');
    if (
      (lat != null && (lat < 23.1 || lat > 23.2)) ||
      (lng != null && (lng < 72.6 || lng > 72.8))
    ) {
      throw new InputError('Those coordinates are not in GIFT City.');
    }
    await store.updateProject(id, {
      addressText: text(form, 'addressText', 300),
      footprint: text(form, 'footprint', 80),
      lat,
      lng,
      regZone: oneOf(form, 'regZone', t.regZone.enumValues, 'zone'),
      sezSubtype: (text(form, 'sezSubtype') as (typeof t.sezSubtype.enumValues)[number]) ?? null,
      regZoneConfidence: oneOf(form, 'confidence', t.confidence.enumValues, 'confidence'),
      regZoneEvidence: text(form, 'evidence', 300),
    });
    if (lat != null && lng != null) {
      await store.setDistances(id, lat, lng);
      if (!(await rerouteAddedPlaces(id, lat, lng))) {
        return 'Saved. The distances to added places could not be measured again: check them under Nearby.';
      }
    }
  });
}

export async function saveUnitAction(
  projectId: string,
  unitId: string | null,
  _: ActionState,
  form: FormData,
) {
  return act(async () => {
    const carpet = num(form, 'carpet', 'Carpet area');
    if (!carpet) throw new InputError('Carpet area is needed.');
    const offers = t.offerMode.enumValues.filter((m) => form.get(`offer-${m}`) === 'on');
    if (!offers.length) throw new InputError('Tick at least one of buy, rent or lease.');
    const range = (low: string, high: string, label: string) => {
      const min = int(form, low, label);
      const max = int(form, high, label) ?? min;
      if (min == null && max != null) throw new InputError(`${label}: give the lowest too.`);
      if (min != null && max! < min)
        throw new InputError(`${label}: the highest is below the lowest.`);
      return [min, max] as const;
    };
    const [priceMin, priceMax] = range('priceMin', 'priceMax', 'Price');
    const [rentMin, rentMax] = range('rentMin', 'rentMax', 'Monthly amount');
    await store.saveConfiguration(projectId, unitId, {
      label: need(form, 'label', 'Label', 80),
      unitKind: oneOf(form, 'unitKind', t.unitKind.enumValues, 'unit kind'),
      bedrooms: int(form, 'bedrooms', 'Bedrooms'),
      carpetAreaSqft: carpet,
      carpetAreaMaxSqft: num(form, 'carpetMax', 'Largest carpet area'),
      areaBasis: oneOf(form, 'areaBasis', ['carpet', 'not_stated'] as const, 'size kind'),
      superBuiltUpAreaSqft: num(form, 'superBuiltUp', 'Super built-up area'),
      offerModes: offers,
      priceMinInr: priceMin,
      priceMaxInr: priceMax,
      priceOnRequest: priceMin == null,
      rentMinInr: rentMin,
      rentMaxInr: rentMax,
      ratePerSqftInr: int(form, 'rate', 'Rate per sq ft'),
      unitsTotal: int(form, 'unitsTotal', 'Units in total'),
      unitsAvailable: int(form, 'unitsAvailable', 'Units available'),
      sort: int(form, 'sort', 'Order') ?? 0,
    });
    // Saving a price is confirming it: it is dated today and credited to PIKORUA.
    if (priceMin != null || rentMin != null) await recordSource(projectId, 'pikorua', ['price']);
  });
}

export async function deleteUnitAction(projectId: string, unitId: string) {
  return act(() => store.deleteConfiguration(projectId, unitId));
}

export async function saveAmenitiesAction(id: string, _: ActionState, form: FormData) {
  return act(async () => {
    await store.setAmenities(id, ticked(form, 'amenity-'), lines(form, 'custom').slice(0, 40));
  });
}

export async function saveExemptionAction(id: string, _: ActionState, form: FormData) {
  return act(() => {
    const value = text(form, 'exemption');
    return store.updateProject(id, {
      reraExemption: value ? oneOf(form, 'exemption', t.reraExemption.enumValues, 'reason') : null,
    });
  });
}

export async function addReraAction(projectId: string, _: ActionState, form: FormData) {
  return act(async () => {
    const registrationNo = need(form, 'registrationNo', 'Registration number', 200);
    await store.addRera({
      projectId,
      registrationNo,
      registrationCode: codeOf(registrationNo),
      approvingAuthority: text(form, 'authority', 120),
      registeredOn: date(form, 'registeredOn', 'Registration date'),
      declaredCompletionDate: date(form, 'completion', 'Completion date'),
    });
  });
}

export async function deleteReraAction(projectId: string, reraId: string) {
  return act(() => store.deleteRera(projectId, reraId));
}

const FILE_KINDS = ['photo', 'floor_plan', 'master_plan', 'brochure', 'price_sheet'] as const;

/** Checks and keeps one file for a project; `form` holds what was said about it. */
async function addFile(
  projectId: string,
  kind: (typeof FILE_KINDS)[number],
  file: File,
  form: FormData,
): Promise<string> {
  if (file.size > MAX_UPLOAD_BYTES) throw new InputError('The file is over 25 MB.');
  const found = await store.getProject(projectId);
  if (!found) throw new InputError('No such project.');
  const gated = kind === 'brochure' || kind === 'price_sheet';
  const data = Buffer.from(await file.arrayBuffer());
  const stem = `${found.project.slug}-${kind.replace('_', '-')}`;
  const saved = gated ? await savePrivatePdf(data, stem) : await savePicture(data, stem);
  const title =
    text(form, 'title', 80) ??
    { brochure: 'Brochure', price_sheet: 'Price sheet', floor_plan: 'Floor plan' }[
      kind as 'brochure'
    ] ??
    found.project.name;
  return store.addMedia({
    projectId,
    kind,
    configurationId: kind === 'floor_plan' ? text(form, 'configurationId') : null,
    category: text(form, 'category', 40),
    title,
    altText: `${title}: ${found.project.name}`,
    accessTier: gated ? 'otp' : 'open',
    isArtistImpression: form.get('artist') === 'on',
    // With no order given it goes last, so a new picture never takes over as the cover.
    sort:
      int(form, 'sort', 'Order') ??
      1 + Math.max(0, ...found.media.filter((m) => m.kind === kind).map((m) => m.sort)),
    ...saved,
  });
}

export async function uploadAction(projectId: string, _: ActionState, form: FormData) {
  return act(async () => {
    const kind = oneOf(form, 'kind', FILE_KINDS, 'file type');
    const file = form.get('file');
    if (!(file instanceof File) || !file.size) throw new InputError('Choose a file.');
    await addFile(projectId, kind, file, form);
    return 'Uploaded.';
  });
}

/** The brochure sent with a new project, checked before anything is made. */
async function brochureIn(form: FormData): Promise<File | null> {
  const file = form.get('file');
  if (!(file instanceof File) || !file.size) return null;
  if (file.size > MAX_UPLOAD_BYTES) throw new InputError('The file is over 25 MB.');
  if ((await file.slice(0, 5).text()) !== '%PDF-') {
    throw new InputError('The brochure must be a PDF file.');
  }
  return file;
}

/** Keeps a new project's brochure and reads it if it can. Answers with the screen to go to. */
async function withBrochure(projectId: string, file: File | null): Promise<string> {
  const page = `/admin/projects/${projectId}`;
  if (!file) return page;
  try {
    const mediaId = await addFile(projectId, 'brochure', file, new FormData());
    if (!readingAvailable()) return `${page}?tab=files`;
    await readIntoSuggestion(projectId, mediaId);
    await startHomeReading(projectId, mediaId);
    return `${page}/reading`;
  } catch (cause) {
    // The project is made: a brochure that will not save or read is sorted on its own screen.
    console.error('brochure not read', cause instanceof Error ? cause.message : cause);
    return `${page}?tab=files`;
  }
}

export async function saveMediaAction(
  projectId: string,
  mediaId: string,
  _: ActionState,
  form: FormData,
) {
  return act(async () => {
    await store.updateMedia(projectId, mediaId, {
      title: need(form, 'title', 'Title', 80),
      sort: int(form, 'sort', 'Order') ?? 0,
      isArtistImpression: form.get('artist') === 'on',
      // Only a photo's form asks for its section; a plan keeps what it has.
      ...(form.has('category') ? { category: text(form, 'category', 40) } : {}),
    });
  });
}

export async function deleteMediaAction(projectId: string, mediaId: string) {
  return act(() => store.deleteMedia(projectId, mediaId));
}

export async function brochurePagesAction(
  projectId: string,
  mediaId: string,
  _: ActionState,
  form: FormData,
) {
  return act(async () => {
    const pages = ticked(form, 'page-')
      .map(Number)
      .filter((n) => Number.isInteger(n) && n > 0);
    const todo = oneOf(
      form,
      'todo',
      ['photo', 'floor_plan', 'master_plan', 'remove'],
      'thing to do',
    );
    if (todo === 'remove') {
      await removeBrochurePages(projectId, mediaId, pages);
      return 'Pages removed.';
    }
    await picturesFromPages(projectId, mediaId, pages, todo, form.get('artist') === 'on');
    return 'Added to the project.';
  });
}

export async function readBrochureAction(projectId: string, mediaId: string) {
  const result = await act(async () => {
    await readIntoSuggestion(projectId, mediaId);
    await startHomeReading(projectId, mediaId);
  });
  if (result.error) return result;
  redirect(`/admin/projects/${projectId}/reading`);
}

export async function applyReadingAction(projectId: string, _: ActionState, form: FormData) {
  return act(async () => {
    await applyReading(projectId, {
      overview: form.get('overview') === 'on',
      highlights: form.get('highlights') === 'on',
      specifications: form.get('specifications') === 'on',
      amenities: form.get('amenities') === 'on',
      facts: form.get('facts') === 'on',
      units: ticked(form, 'unit-').map(Number),
    });
    return 'Copied. Check the project before publishing.';
  });
}

export async function nameHomesAction(projectId: string, _: ActionState, form: FormData) {
  return act(async () => {
    const ids = ticked(form, 'name-');
    if (!ids.length) throw new InputError('Tick the homes to name.');
    const named = await nameHomes(projectId, ids);
    return `${named} named. Check them before publishing.`;
  });
}

export async function setHomesAction(projectId: string, _: ActionState, form: FormData) {
  return act(async () => {
    const picks = [...form.entries()].flatMap(([key, value]) =>
      key.startsWith('home-') && HOME_CHOICES.includes(String(value))
        ? [{ id: key.slice('home-'.length), name: String(value) }]
        : [],
    );
    if (!picks.length) throw new InputError('Choose what at least one home is.');
    const set = await setHomes(projectId, picks);
    return `${set} saved. Press “Publish changes” to put them on the site.`;
  });
}

export async function publishAction(id: string, published: boolean) {
  return act(async () => {
    await store.setPublished(id, published);
    return published ? 'Published: this version is on the site now.' : 'Taken off the site.';
  });
}

export async function deleteProjectAction(id: string, _: ActionState, form: FormData) {
  const result = await act(async () => {
    if (form.get('sure') !== 'on') throw new InputError('Tick the box to delete.');
    await store.deleteDraft(id);
  });
  if (result.error) return result;
  redirect('/admin');
}

export async function importAction(_: ActionState, form: FormData) {
  let next = '';
  const result = await act(async () => {
    const input = need(form, 'registration', 'Registration number or code', 200);
    const brochure = await brochureIn(form);
    const { id } = await importFromRera(input, int(form, 'blockNo', 'Block number'));
    next = await withBrochure(id, brochure);
  });
  return result.error ? result : { ...result, next };
}

export async function findGiftAction(): Promise<{
  error: string | null;
  found: GiftCandidate[];
}> {
  await requireAdmin();
  try {
    return { error: null, found: await findGiftCandidates() };
  } catch (cause) {
    console.error('district list failed', cause instanceof Error ? cause.message : cause);
    return { error: 'GujRERA did not answer. Try again in a few minutes.', found: [] };
  }
}

/** One project of "bring in all". Drafts are on no public page, so nothing is rebuilt. */
export async function bringInAction(
  projectId: string,
  regNo: string,
  blockNo: number | null,
): Promise<BringInResult> {
  await requireAdmin();
  if (!/^\d{1,12}$/.test(projectId) || !/^PR\/GJ\//i.test(regNo) || regNo.length > 200) {
    return { status: 'failed', message: 'That is not a GujRERA project.' };
  }
  return bringIn({ projectId, regNo }, blockNo);
}

export async function saveDeveloperAction(id: string | null, _: ActionState, form: FormData) {
  return act(async () => {
    const website = text(form, 'website', 200);
    if (website && !/^https?:\/\//.test(website)) {
      throw new InputError('A website starts with https://');
    }
    await store.saveDeveloper(id, {
      name: need(form, 'name', 'Name', 120),
      about: text(form, 'about', 1000),
      website,
    });
  });
}
