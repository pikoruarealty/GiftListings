/**
 * Construction progress from the developer's latest quarterly filing on GujRERA: how far each
 * block and stage has got, the overall history, the declared completion date and the site photos
 * filed with it. The same public endpoints as GujRERA's own pages (seen 2026-12-28).
 *
 * The filing also carries people's names and details: only the named fields below are read.
 */
import type { BuildBlock, ConstructionReading, StageKey } from '@/data/types';
import { legacyTlsFetch } from './legacy-tls-fetch';
import { RegulatorError } from './types';

const ORIGIN = 'https://gujrera.gujarat.gov.in';
const HEADERS = { Accept: 'application/json', 'User-Agent': 'GiftCityDekho-RERA-Check/1.0' };
const TIMEOUT_MS = 30_000;
/** A filed site photo is a few megabytes; anything far past that is not one. */
const MAX_PHOTO_BYTES = 15 * 1024 * 1024;
const MAX_BLOCKS = 30;
const MAX_PHOTOS = 24;

export interface FiledPhoto {
  /** GujRERA's id of the file. */
  uid: string;
  caption: string | null;
}

export interface ProgressFiling {
  reading: ConstructionReading;
  photos: FiledPhoto[];
}

export interface ProgressSource {
  read(projectId: string, now?: Date): Promise<ProgressFiling>;
  /** The file, or null when it is not a JPEG or PNG picture. */
  photo(uid: string): Promise<Uint8Array | null>;
}

const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null;

/** 0 to 100 with one decimal, from a number or its text ("61.29"); null otherwise. */
export function percentOf(value: unknown): number | null {
  const n =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && /^\s*\d+(\.\d+)?\s*$/.test(value)
        ? Number(value)
        : NaN;
  return n >= 0 && n <= 100 ? Math.round(n * 10) / 10 : null;
}

const dayOf = (value: unknown): string | null =>
  /^(\d{4}-\d{2}-\d{2})/.exec(typeof value === 'string' ? value : '')?.[1] ?? null;

/** The stages of Form 1, with the field each percentage is filed under. */
const STAGES: [StageKey, field: string, proposed?: string][] = [
  ['excavation', 'excavationWrokDone'],
  ['plinth', 'plinthWorkDone'],
  ['podium', 'podiumsWorkDone'],
  ['stilt', 'stiltFloorWorkDone'],
  ['slabs', 'slabsWorkDone'],
  ['internal', 'internalDetailsWrkDone'],
  ['plumbing', 'plumbingWorkDone', 'plumbingProposedFlag'],
  ['plaster', 'plasterWorkDone', 'plasterProposedFlag'],
  ['sanitary', 'sanitaryFittings'],
  ['staircases', 'staircases'],
  ['external', 'externalDetail'],
  ['terrace', 'terraceWorkDone', 'terraceProposedFlag'],
  ['lifts', 'liftsWorkDone', 'liftsProposedFlag'],
  ['installations', 'installationOfAll'],
];

export function blocksOf(form: unknown): BuildBlock[] {
  return list(record(form).formOneAList)
    .slice(0, MAX_BLOCKS)
    .flatMap((entry) => {
      const block = record(entry);
      const name = text(block.blockName);
      if (!name) return [];
      const floors = Number(block.noOfFloors);
      return [
        {
          name: name.slice(0, 60),
          percent: percentOf(block.blockProgress),
          floors: Number.isInteger(floors) && floors > 0 ? floors : null,
          stages: STAGES.flatMap(([key, field, proposed]) => {
            if (proposed && block[proposed] === false) return [];
            const percent = percentOf(block[field]);
            return percent === null ? [] : [{ key, percent }];
          }),
        },
      ];
    });
}

const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

/**
 * The last filing actually sent in. GujRERA lists every quarter to come as well, and names the
 * final one "Q-E", dated at completion; half-yearly "BWA" returns are not progress reports.
 */
export function lastFiling(rows: unknown, now: Date) {
  const today = now.toISOString().slice(0, 10);
  let found: { quarter: string; periodEndsOn: string | null; filedOn: string } | null = null;
  for (const entry of list(rows)) {
    const row = record(entry);
    const quarter = text(row.quarterName);
    const filedOn = dayOf(row.submittedOn);
    if (!quarter || !/^(Q|X)-(\d+|E)$/.test(quarter) || !filedOn || filedOn > today) continue;
    if (row.status !== 'SUBMITTED' || (found && filedOn <= found.filedOn)) continue;
    const ends = dayOf(row.endDate);
    found = { quarter, periodEndsOn: ends && ends <= today ? ends : null, filedOn };
  }
  return found;
}

/**
 * GujRERA's progress by filing ("October 2026"). The final filing is labelled with the month
 * after completion, still to come: it belongs to the month it was sent in.
 */
export function historyOf(
  rows: unknown,
  now: Date,
  lastFiledOn: string | null = null,
): ConstructionReading['history'] {
  const thisMonth = now.toISOString().slice(0, 7);
  const points = list(rows)
    .flatMap((entry) => {
      const row = record(entry);
      const found = /^([a-z]+)\s+(\d{4})$/i.exec(text(row.qtr_name) ?? '');
      const month = found ? MONTHS.indexOf(found[1]!.toLowerCase()) + 1 : 0;
      const percent = percentOf(row.project_progress);
      if (!month || percent === null) return [];
      const label = `${found![2]}-${String(month).padStart(2, '0')}`;
      const key = label <= thisMonth ? label : (lastFiledOn?.slice(0, 7) ?? null);
      return key ? [{ month: key, percent }] : [];
    })
    .sort((a, b) => a.month.localeCompare(b.month));
  // One point a month: the later of two.
  return [...new Map(points.map((p) => [p.month, p])).values()];
}

const UID = /^[A-Za-z0-9]{16,200}$/;

/** A caption someone wrote, not the file's name ("8023_325581_250925_150036.jpg"). */
const captionOf = (value: string | null) =>
  value && !/\.(jpe?g|png|webp|pdf)$/i.test(value) && /\p{L}{2}/u.test(value)
    ? value.slice(0, 120)
    : null;

/**
 * The picture ids of a filing: the slots of each block's photo list (all but the approvals,
 * which are papers) and the block's list of photos by name.
 */
export function photosOf(form: unknown, byName: unknown[]): FiledPhoto[] {
  const found = new Map<string, string | null>();
  const add = (uid: unknown, caption: string | null) => {
    if (typeof uid === 'string' && UID.test(uid) && !found.has(uid)) {
      found.set(uid, captionOf(caption));
    }
  };
  for (const entry of list(record(form).formOneAList).slice(0, MAX_BLOCKS)) {
    for (const item of list(record(entry).photoDocList)) {
      for (const [key, value] of Object.entries(record(item))) {
        if (!key.endsWith('UId') || /approval/i.test(key)) continue;
        const remarks = record(item)[key.replace(/UId$/, 'Remarks')];
        add(value, text(remarks) ?? text(record(item).photoName));
      }
    }
  }
  for (const reply of byName) {
    for (const uid of list(record(record(reply).data).photoList)) add(uid, null);
  }
  return [...found].slice(0, MAX_PHOTOS).map(([uid, caption]) => ({ uid, caption }));
}

export function createProgressSource(
  fetchImpl: (url: string, init?: RequestInit) => Promise<Response> = legacyTlsFetch,
  delayMs = 300,
): ProgressSource {
  const call = async (path: string): Promise<Response> => {
    if (delayMs) await new Promise((resolve) => setTimeout(resolve, delayMs));
    let response: Response;
    try {
      response = await fetchImpl(`${ORIGIN}${path}`, {
        headers: HEADERS,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new RegulatorError('unavailable', 'GujRERA did not answer. Try again later.');
    }
    if (!response.ok) {
      throw new RegulatorError(
        'unavailable',
        `GujRERA answered with an error (${response.status}).`,
      );
    }
    return response;
  };
  const data = async (path: string): Promise<unknown> => {
    const response = await call(path);
    try {
      return record(await response.json()).data;
    } catch {
      throw new RegulatorError('unexpected_response', 'GujRERA returned something unreadable.');
    }
  };
  /** A piece that is nice to have. */
  const maybe = (path: string) => data(path).catch(() => null);

  return {
    async read(projectId, now = new Date()) {
      if (!/^\d{1,12}$/.test(projectId)) {
        throw new RegulatorError('unexpected_response', 'Not a GujRERA project id.');
      }
      const latest = record(await data(`/quarter/public/get-qtr-form-details/${projectId}`));
      const formId = String(latest.formOneId ?? '');
      if (!/^\d{1,12}$/.test(formId)) {
        throw new RegulatorError('not_found', 'GujRERA lists no quarterly filing for it yet.');
      }
      const form = record(await data(`/formone/public/getfrom-one-byformone-id/${formId}`));
      const blocks = blocksOf(form);
      const filing = lastFiling(await maybe(`/quarter/public/getprojectqtrs/${projectId}`), now);
      const detail = record(await maybe(`/project_reg/public/getproject-details/${projectId}`));
      const history = historyOf(
        await maybe(`/quarter/get-project-progress/${projectId}`),
        now,
        filing?.filedOn,
      );
      const byName: unknown[] = [];
      for (const block of blocks) {
        const path = `/formone/public/getfrom-one-photos-by-name/${projectId}/${encodeURIComponent(block.name)}`;
        // The reply wraps its list in "data", which `photosOf` expects.
        byName.push({ data: await maybe(path) });
      }
      return {
        reading: {
          quarter: filing?.quarter ?? null,
          periodEndsOn: filing?.periodEndsOn ?? null,
          filedOn: filing?.filedOn ?? null,
          percent: percentOf(form.progressReport) ?? history.at(-1)?.percent ?? null,
          blocks,
          history,
          completionDate: dayOf(record(detail.projectDetail).completionDate),
        },
        photos: photosOf(form, byName),
      };
    },

    async photo(uid) {
      if (!UID.test(uid)) return null;
      const response = await call(`/vdms/download/${uid}`);
      const bytes = new Uint8Array(await response.arrayBuffer());
      const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
      const png = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
      return (jpeg || png) && bytes.length <= MAX_PHOTO_BYTES ? bytes : null;
    },
  };
}

// ---------------------------------------------------------------- what changed

/** Smaller moves than these are filing noise, not news. */
const OVERALL_STEP = 1;
const STAGE_STEP = 5;

export interface ProgressChange {
  construction: boolean;
  completion: { from: string | null; to: string } | null;
}

/** What is new since the last reading. A first reading is news: the progress itself. */
export function changesSince(
  before: ConstructionReading | null,
  after: ConstructionReading,
  newPhotos: number,
): ProgressChange {
  if (!before) return { construction: after.percent !== null || newPhotos > 0, completion: null };
  const moved = (a: number | null, b: number | null, step: number) =>
    b !== null && (a === null || Math.abs(b - a) >= step);
  const stageMoved = after.blocks.some((block) => {
    const was = before.blocks.find((b) => b.name === block.name);
    return block.stages.some((s) =>
      moved(was?.stages.find((w) => w.key === s.key)?.percent ?? null, s.percent, STAGE_STEP),
    );
  });
  const to = after.completionDate;
  return {
    construction: moved(before.percent, after.percent, OVERALL_STEP) || stageMoved || newPhotos > 0,
    completion:
      to && before.completionDate && to !== before.completionDate
        ? { from: before.completionDate, to }
        : null,
  };
}
