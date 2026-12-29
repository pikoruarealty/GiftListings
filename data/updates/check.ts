/**
 * Reads GujRERA for published projects and drafts an update where something is new. Nothing here
 * publishes: a person looks at the draft and its pictures first.
 */
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { todayInIndia } from '@/lib/dates';
import { createGujreraAdapter } from '@/lib/rera/gujrera';
import { RegulatorError } from '@/lib/rera/types';
import { changesSince, createProgressSource, type ProgressSource } from '@/lib/rera/progress';
import { removeUpload, savePicture } from '@/lib/uploads';
import * as store from '../db/updates';
import type { UpdatePhoto } from '../types';

/** Smaller pictures are thumbnails, and not worth sending. */
const MIN_EDGE = 600;
/** Enough to show how it looks; a phone message carries one. */
const MAX_PHOTOS = 8;

export interface CheckDeps {
  source: ProgressSource;
  projectIdOf(registrationNo: string, known: string | null): Promise<string>;
  savePhoto(bytes: Buffer): Promise<{ url: string; width: number; height: number } | null>;
}

export function checkDeps(): CheckDeps {
  const adapter = createGujreraAdapter();
  return {
    source: createProgressSource(),
    projectIdOf: (number, known) => adapter.projectIdOf!(number, known),
    async savePhoto(bytes) {
      const { width = 0, height = 0 } = await sharp(bytes)
        .metadata()
        .catch(() => ({ width: 0, height: 0 }));
      if (Math.max(width, height) < MIN_EDGE) return null;
      return savePicture(bytes, 'progress', { format: 'jpeg', maxEdge: 1600 });
    },
  };
}

export interface CheckResult {
  /** Kinds drafted: "construction", "completion". */
  drafted: string[];
}

/** One registration of one project. */
export async function checkRegistration(
  projectId: string,
  registrationNo: string,
  deps: CheckDeps,
): Promise<CheckResult> {
  const last = await store.lastReading(registrationNo);
  const externalId = await deps.projectIdOf(registrationNo, last?.externalId ?? null);
  const filing = await deps.source.read(externalId).catch((cause: unknown) => {
    // Nothing filed yet is how every new registration starts, not a failure.
    if (cause instanceof RegulatorError && cause.code === 'not_found') return null;
    throw cause;
  });
  if (!filing) return { drafted: [] };
  const { reading, photos } = filing;

  const draft = (await store.updatesOf(projectId, 'draft')).find(
    (u) => u.registrationNo === registrationNo && u.data.kind === 'construction',
  );
  const seen = await store.seenPictures(projectId, registrationNo);
  const looked = new Set(last?.photoUids ?? []);
  const fresh: UpdatePhoto[] = [];
  for (const photo of photos.filter((p) => !looked.has(p.uid))) {
    const bytes = await deps.source.photo(photo.uid);
    looked.add(photo.uid);
    if (!bytes) continue;
    // The same picture is often filed in several slots.
    const hash = createHash('sha256').update(bytes).digest('hex');
    if (seen.has(hash) || fresh.length >= MAX_PHOTOS) continue;
    seen.add(hash);
    const saved = await deps.savePhoto(Buffer.from(bytes));
    if (saved) fresh.push({ ...saved, hash, caption: photo.caption });
  }

  const change = changesSince(last?.reading ?? null, reading, fresh.length);
  const drafted: string[] = [];
  const asOf = reading.filedOn ?? reading.periodEndsOn ?? todayInIndia();
  if (change.construction) {
    const published = (await store.updatesOf(projectId, 'published')).find(
      (u) => u.registrationNo === registrationNo && u.data.kind === 'construction',
    );
    const before =
      published?.data.kind === 'construction'
        ? published.data.percent
        : (last?.reading.percent ?? null);
    const kept = [...fresh, ...(draft?.photos ?? [])].slice(0, MAX_PHOTOS);
    await store.saveDraft({
      projectId,
      registrationNo,
      data: { kind: 'construction', previousPercent: before, ...reading },
      photos: kept,
      asOf,
    });
    for (const photo of draft?.photos ?? []) {
      if (!kept.some((k) => k.url === photo.url)) await removeUpload(photo.url);
    }
    drafted.push('construction');
  }
  if (change.completion) {
    await store.saveDraft({
      projectId,
      registrationNo,
      data: { kind: 'completion', ...change.completion },
      asOf,
    });
    drafted.push('completion');
  }
  // Only once the drafts are in, so a failure is tried again next time.
  await store.saveReading(registrationNo, { externalId, reading, photoUids: [...looked] });
  return { drafted };
}

export interface CheckSummary {
  checked: number;
  drafts: number;
  /** "Name: why" for each that could not be read. */
  failed: string[];
}

/** Every published project with a registration, or only those named by id or registration. */
export async function checkPublished(
  projectIds?: string[],
  deps: CheckDeps = checkDeps(),
  only?: ReadonlySet<string>,
): Promise<CheckSummary> {
  const summary: CheckSummary = { checked: 0, drafts: 0, failed: [] };
  for (const row of await store.publishedRegistrations(projectIds)) {
    if (!row.registrationNo || (only && !only.has(row.registrationNo))) continue;
    try {
      const { drafted } = await checkRegistration(row.projectId, row.registrationNo, deps);
      summary.checked += 1;
      summary.drafts += drafted.length;
    } catch (cause) {
      summary.failed.push(`${row.name}: ${cause instanceof Error ? cause.message : 'unknown'}`);
    }
  }
  return summary;
}
