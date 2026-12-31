/**
 * Reads the homes of a brochure the way PropCompare does (`src/lib/ocr/agent/agent.ts`): map every
 * home and its floors, read each in its own conversation (the first alone, then four at a time),
 * look again at what was doubted, and join only homes identical in every figure. Paid.
 */
import type { ReadUnit } from '../brochure-reading';
import { basisOf, toSqft, type AreaBasis, type AreaRow } from './areas';
import { Budget, converse, LoopError, type AnswerBook, type Job } from './loop';
import { ProviderError, type SendChat } from './provider';
import type { ChatMessage } from './request';
import {
  brochureContext,
  homeTask,
  orchestratorTask,
  parseHome,
  parseMap,
  parseVerdicts,
  rulebookMessage,
  verifierTask,
  type HomeRead,
  type MapHome,
  type VerifyItem,
} from './roles';
import { pageTools, rowsIn, type PageSource } from './tools';

export interface HomesReading {
  units: ReadUnit[];
  doubts: string[];
  cost: number;
}

export interface HomesJob {
  source: PageSource;
  send: SendChat;
  answers: AnswerBook;
  model: string;
  capUsd: number;
}

const AT_ONCE = 4;
/** Doubted items a verifier is asked about in one conversation. */
const BATCH = 8;

/** The pages of a home its reader has not opened with view_region. */
function notOpened(home: MapHome, messages: ChatMessage[]): number[] {
  const opened = new Set(
    messages.flatMap((m) =>
      m.role === 'assistant'
        ? (m.tool_calls ?? []).flatMap((call) => {
            if (call.function.name !== 'view_region') return [];
            try {
              return [Number((JSON.parse(call.function.arguments) as { page?: unknown }).page)];
            } catch {
              return [];
            }
          })
        : [],
    ),
  );
  return [...new Set(home.drawings.map((d) => d.page))].filter((p) => !opened.has(p));
}

async function inTurns<T, R>(
  items: T[],
  most: number,
  work: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(most, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        results[i] = await work(items[i]!);
      }
    }),
  );
  return results;
}

/** "A-3302", or "A-3" where a key plan numbers only the position on a floor. */
const flatName = (flat: string): string | null => {
  const found = /^([A-Z])\s*-?\s*(\d{1,4})$/i.exec(flat.trim());
  return found ? `${found[1]!.toUpperCase()}-${Number(found[2])}` : null;
};

/** A home as read, as the unit the rest of the site takes. Figures not read are left out. */
export function unitOfHome(read: HomeRead, home: MapHome, doubts: string[]): ReadUnit | null {
  const figure = new Map<AreaBasis, { min: number; max: number | null }>();
  for (const row of read.areas) {
    const basis = basisOf(row.label);
    if (!basis) continue;
    const min = toSqft(row.value, row.unit);
    if (min === null) {
      doubts.push(
        `${read.name}: "${row.label}" ${row.value} has no unit we can read (page ${row.page}).`,
      );
      continue;
    }
    const max = row.valueMax ? toSqft(row.valueMax, row.unit) : null;
    const held = figure.get(basis);
    if (!held) figure.set(basis, { min, max });
    else if (held.min !== min) {
      doubts.push(
        `${read.name}: two ${basis} areas, ${held.min} and ${min} sq ft (page ${row.page}).`,
      );
    }
  }
  const carpet = figure.get('carpet');
  const built = figure.get('super');
  const rera = figure.get('rera');
  const size = carpet ?? built ?? figure.get('unstated') ?? rera;
  if (!size) {
    const seen = read.areas.map((a) => `"${a.label}" ${a.value} ${a.unit ?? '(no unit)'}`);
    doubts.push(
      `${home.name}: no size of the home was read, so it is left out. Read: ${seen.join('; ') || 'no area'}.`,
    );
    return null;
  }
  const penthouse = home.penthouse || /penthouse/i.test(read.name);
  const levels = new Set(home.drawings.map((d) => d.level).filter(Boolean));
  const name = read.name.replace(/\b(lower|upper)\b\s*/gi, '').trim();
  const balcony = figure.get('balcony');
  const flats = [...new Set(read.flats.flatMap((f) => flatName(f) ?? []))];
  return {
    label: (/studio/i.test(name) || !penthouse || /penthouse/i.test(name)
      ? name
      : `${name} Penthouse`
    ).slice(0, 60),
    unitKind: penthouse ? 'penthouse' : 'apartment',
    bedrooms: read.bedrooms || null,
    areaSqft: size.min,
    areaMaxSqft: size.max && size.max > size.min ? size.max : null,
    superBuiltUpSqft: built?.min ?? null,
    areaBasis: carpet ? 'carpet' : 'not_stated',
    ...(rera ? { reraSqft: rera.min } : {}),
    ...(balcony ? { balconySqft: balcony.min } : {}),
    ...(flats.length ? { flats } : {}),
    ...(levels.size > 1 && !penthouse ? { duplex: true } : {}),
    page: home.drawings[0]!.page,
  };
}

/** Homes alike in every figure are one, printed for all their flats (PropCompare's rule). */
export function joinIdentical(units: ReadUnit[]): ReadUnit[] {
  const seen = new Map<string, ReadUnit>();
  for (const unit of units) {
    const key = JSON.stringify([
      unit.unitKind,
      unit.bedrooms,
      unit.duplex ?? false,
      unit.areaSqft,
      unit.areaMaxSqft,
      unit.superBuiltUpSqft,
      unit.reraSqft ?? null,
      unit.balconySqft ?? null,
    ]);
    const held = seen.get(key);
    if (!held) seen.set(key, { ...unit });
    else if (unit.flats?.length) held.flats = [...new Set([...(held.flats ?? []), ...unit.flats])];
  }
  return [...seen.values()];
}

export async function readHomes(given: HomesJob): Promise<HomesReading> {
  const { source } = given;
  const job: Job = {
    send: given.send,
    answers: given.answers,
    budget: new Budget(given.capUsd),
    model: given.model,
    tools: pageTools(source),
  };
  const pages: string[][] = [];
  for (let page = 1; page <= source.pageCount; page++) {
    pages.push(rowsIn(await source.text(page)));
  }
  const shared = [rulebookMessage(), brochureContext(pages)] as const;
  const doubts: string[] = [];

  // 1. The map: every home, and every page and floor it is drawn on.
  const map = await converse(job, {
    key: 'orchestrator',
    effort: 'medium',
    system: shared[0],
    opening: [shared[1], orchestratorTask()],
    accept: (content) => parseMap(content, source.pageCount),
    maxTurns: 30,
  });
  doubts.push(...map.doubts);

  // 2. Each home in its own conversation: the first alone, so the rest read what it cached.
  const readOne = async (home: MapHome): Promise<HomeRead | null> => {
    try {
      return await converse(job, {
        key: `home-${home.id}`,
        effort: 'medium',
        system: shared[0],
        opening: [shared[1], homeTask(home)],
        accept: (content) => parseHome(content, home, source.pageCount),
        stillToDo: (messages) => {
          const left = notOpened(home, messages);
          return left.length
            ? `You answered without opening page ${left.join(', ')}. Open each with view_region, then give the whole answer again from what is printed there.`
            : null;
        },
        maxTurns: 20,
      });
    } catch (cause) {
      if (!(cause instanceof LoopError) && !(cause instanceof ProviderError)) throw cause;
      doubts.push(`${home.name} (page ${home.drawings[0]!.page}) was not read: ${cause.message}`);
      return null;
    }
  };
  const [first, ...rest] = map.homes;
  const reads = first ? [await readOne(first), ...(await inTurns(rest, AT_ONCE, readOne))] : [];

  // 3. What a reader doubted, looked at again by a verifier that sees only the page.
  const pending = map.homes.flatMap((home, h) =>
    (reads[h]?.doubts ?? []).map((doubt, d) => ({
      home: h,
      doubt,
      item: {
        id: `d${h + 1}-${d + 1}`,
        home: home.name,
        subject: doubt.subject ?? 'the home',
        problem: doubt.why,
        pages: home.drawings
          .filter((x) => doubt.page === null || x.page === doubt.page)
          .map((x) => ({ page: x.page, box: x.box })),
      } satisfies VerifyItem,
    })),
  );
  for (let start = 0; start < pending.length; start += BATCH) {
    const batch = pending.slice(start, start + BATCH);
    const items = batch.map((p) => p.item);
    let verdicts: ReturnType<typeof parseVerdicts> = [];
    try {
      verdicts = await converse(job, {
        key: `verify-${start / BATCH + 1}`,
        effort: 'high',
        system: shared[0],
        opening: [shared[1], verifierTask(items)],
        accept: (content) => parseVerdicts(content, items),
        maxTurns: 15,
      });
    } catch (cause) {
      if (!(cause instanceof LoopError) && !(cause instanceof ProviderError)) throw cause;
    }
    for (const { home, doubt, item } of batch) {
      const verdict = verdicts.find((v) => v.id === item.id);
      const read = reads[home]!;
      if (verdict?.verdict === 'confirmed') continue;
      if (verdict?.verdict === 'corrected') {
        const row = read.areas.find((a) => a.label === doubt.subject) as AreaRow | undefined;
        if (row) {
          Object.assign(row, { value: verdict.value, unit: verdict.unit ?? row.unit });
          continue;
        }
      }
      doubts.push(`${read.name}: ${doubt.why}${doubt.page ? ` (page ${doubt.page})` : ''}`);
    }
  }

  const units = map.homes.flatMap((home, i) => {
    const read = reads[i];
    return (read && unitOfHome(read, home, doubts)) || [];
  });
  return { units: joinIdentical(units), doubts, cost: job.budget.spentUsd };
}
