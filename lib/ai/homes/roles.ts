/**
 * What each role is asked, the shape it answers in, and the code that checks the answer. Ported
 * from PropCompare (`src/lib/ocr/agent/roles.ts`): an orchestrator maps every home and all the
 * pages and floors it is drawn on, one reader reads each home, and a verifier looks again only at
 * what was doubted.
 */
import { RULEBOOK } from './rulebook';
import { text, type ChatMessage } from './request';
import type { AreaRow } from './areas';
import type { Box } from './tools';

export class AnswerError extends Error {}

export interface Drawing {
  page: number;
  box: Box;
  /** As printed, for a home on several levels. */
  level: string | null;
}

export interface MapHome {
  id: string;
  name: string;
  penthouse: boolean;
  drawings: Drawing[];
  /** Pages that print its areas apart from its plan. */
  areaPages: number[];
}

export interface Doubt {
  /** The area's label, or null for a doubt about the whole home. */
  subject: string | null;
  page: number | null;
  why: string;
}

export interface HomeRead {
  name: string;
  bedrooms: number | null;
  areas: AreaRow[];
  flats: string[];
  doubts: Doubt[];
}

type Json = Record<string, unknown>;
const object = (v: unknown): v is Json => !!v && typeof v === 'object' && !Array.isArray(v);

export function answerJson(content: string): Json {
  const trimmed = content
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');
  let value: unknown;
  try {
    value = JSON.parse(trimmed);
  } catch {
    throw new AnswerError('it was not JSON');
  }
  if (!object(value)) throw new AnswerError('it was not a JSON object');
  return value;
}

const textOf = (v: unknown): string | null => {
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return typeof v === 'string' && v.trim() ? v.trim() : null;
};

const listOf = (v: unknown, path: string): unknown[] => {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v)) throw new AnswerError(`${path} must be a list`);
  return v;
};

const pageOf = (v: unknown, path: string, pageCount: number): number => {
  const page = Number(v);
  if (!Number.isInteger(page) || page < 1 || page > pageCount) {
    throw new AnswerError(`${path} must be a page from 1 to ${pageCount}`);
  }
  return page;
};

const boxOf = (v: unknown, path: string): Box => {
  const b = object(v) ? v : {};
  const box = {
    left: Number(b.left),
    top: Number(b.top),
    width: Number(b.width),
    height: Number(b.height),
  };
  const fine =
    Object.values(box).every(Number.isFinite) &&
    box.left >= 0 &&
    box.top >= 0 &&
    box.width > 0 &&
    box.height > 0 &&
    box.left + box.width <= 1.01 &&
    box.top + box.height <= 1.01;
  if (!fine) throw new AnswerError(`${path} must be shares of the page from 0 to 1`);
  return box;
};

/** Rows of text layer the shared context gives a page, at most. */
const CONTEXT_ROWS = 60;

export const rulebookMessage = (): ChatMessage => ({
  role: 'system',
  content: [text(RULEBOOK, true)],
});

/** The brochure as every role sees it first: the same bytes for all of them. */
export function brochureContext(pages: string[][]): ChatMessage {
  const lines = [`The brochure has ${pages.length} pages.`, ''];
  pages.forEach((rows, i) => {
    lines.push(`Page ${i + 1}:`);
    if (!rows.length) lines.push('  (no text layer: read it from pictures)');
    else {
      lines.push(...rows.slice(0, CONTEXT_ROWS).map((row) => `  | ${row}`));
      if (rows.length > CONTEXT_ROWS) lines.push('  | ... more (page_text)');
    }
  });
  return { role: 'user', content: [text(lines.join('\n'), true)] };
}

const ask = (body: string): ChatMessage => ({ role: 'user', content: [text(body)] });

export const orchestratorTask = () =>
  ask(`Your task: map every home the brochure draws a plan of, before any home is read.
- Look over all the pages (contact_sheet), then open the plan pages (view_region).
- For each home give every drawing of it: the page, the box around that drawing with its heading and key plan, and the level as printed when the home has several. A lower and an upper floor, or a penthouse and its terrace level, are one home with two drawings.
- areaPages: other pages that print that home's areas (a table by type or flat).
Answer with this JSON:
{"homes": [{"name": string, "penthouse": boolean, "drawings": [{"page": number, "box": {"left","top","width","height"}, "level": string|null}], "areaPages": [number]}], "doubts": [string]}`);

export function parseMap(
  content: string,
  pageCount: number,
): { homes: MapHome[]; doubts: string[] } {
  const json = answerJson(content);
  const homes = listOf(json.homes, 'homes').map((entry, i): MapHome => {
    const path = `homes[${i}]`;
    if (!object(entry)) throw new AnswerError(`${path} must be an object`);
    const name = textOf(entry.name);
    if (!name) throw new AnswerError(`${path}.name is missing`);
    const drawings = listOf(entry.drawings, `${path}.drawings`).map((d, j): Drawing => {
      const at = `${path}.drawings[${j}]`;
      if (!object(d)) throw new AnswerError(`${at} must be an object`);
      return {
        page: pageOf(d.page, `${at}.page`, pageCount),
        box: boxOf(d.box, `${at}.box`),
        level: textOf(d.level),
      };
    });
    if (!drawings.length) throw new AnswerError(`${path}.drawings is empty`);
    return {
      id: `h${i + 1}`,
      name,
      penthouse: entry.penthouse === true || /penthouse/i.test(name),
      drawings,
      areaPages: listOf(entry.areaPages, `${path}.areaPages`).map((p) =>
        pageOf(p, `${path}.areaPages`, pageCount),
      ),
    };
  });
  if (homes.length > 60) throw new AnswerError('more than 60 homes: join only identical ones');
  return { homes, doubts: listOf(json.doubts, 'doubts').flatMap((d) => textOf(d) ?? []) };
}

export const homeTask = (home: MapHome) =>
  ask(`Your task: read one home, "${home.name}". Its drawings:
${home.drawings
  .map(
    (d) => `- page ${d.page}${d.level ? `, level "${d.level}"` : ''}, box ${JSON.stringify(d.box)}`,
  )
  .join(
    '\n',
  )}${home.areaPages.length ? `\nIts areas are also printed on page ${home.areaPages.join(', ')}.` : ''}
Open every one of those pages with view_region, enlarged enough to read the heading's figures and the key plan's flat numbers. Copy every area printed for this home, each as its own row.
Answer with this JSON:
{"name": string, "bedrooms": number|null, "areas": [{"label": string as printed (the words before the figure), "value": string, "valueMax": string|null, "unit": string|null, "page": number}], "flats": [string], "doubts": [{"subject": area label|null, "page": number, "why": string}]}`);

export function parseHome(content: string, home: MapHome, pageCount: number): HomeRead {
  const json = answerJson(content);
  const areas = listOf(json.areas, 'areas').map((entry, i): AreaRow => {
    const path = `areas[${i}]`;
    if (!object(entry)) throw new AnswerError(`${path} must be an object`);
    const [label, value] = [textOf(entry.label), textOf(entry.value)];
    if (!label || !value) throw new AnswerError(`${path} needs its label and value as printed`);
    return {
      label,
      value,
      valueMax: textOf(entry.valueMax),
      unit: textOf(entry.unit),
      page: pageOf(entry.page, `${path}.page`, pageCount),
    };
  });
  const beds = json.bedrooms === null ? null : Number(json.bedrooms);
  return {
    name: textOf(json.name) ?? home.name,
    bedrooms: beds !== null && Number.isInteger(beds * 2) && beds >= 0 && beds < 10 ? beds : null,
    areas,
    flats: listOf(json.flats, 'flats').flatMap((f) => textOf(f) ?? []),
    doubts: listOf(json.doubts, 'doubts').flatMap((d): Doubt[] => {
      const said = textOf(d);
      if (said) return [{ subject: null, page: null, why: said }];
      const why = object(d) ? textOf(d.why) : null;
      if (!object(d) || !why) return [];
      return [{ subject: textOf(d.subject), page: Number(d.page) || null, why }];
    }),
  };
}

export interface VerifyItem {
  id: string;
  home: string;
  subject: string;
  problem: string;
  pages: { page: number; box: Box }[];
}

export type Verdict =
  | { id: string; verdict: 'confirmed' }
  | { id: string; verdict: 'corrected'; label: string; value: string; unit: string | null }
  | { id: string; verdict: 'unresolved'; note: string };

export const verifierTask = (items: VerifyItem[]) =>
  ask(`Your task: check these items against the brochure, each on its own. Another reader read them; you see only what they read, not why. For each, look at the page (view_region, text_in_box) and decide:
- "confirmed": what was read is what is printed, or the doubt is settled by the page;
- "corrected": the figure is printed differently; give its label, value and unit exactly as printed;
- "unresolved": the page does not settle it. Never guess.

Items:
${items
  .map(
    (item) =>
      `- ${item.id}: ${item.home}: ${item.subject}. In doubt because: ${item.problem}. Look at ${item.pages
        .map((p) => `page ${p.page} box ${JSON.stringify(p.box)}`)
        .join('; ')}`,
  )
  .join('\n')}

Answer with this JSON:
{"verdicts": [{"id": string, "verdict": "confirmed"|"corrected"|"unresolved", "label": for corrected, "value": for corrected, "unit": for corrected, "note": one sentence}]}`);

export function parseVerdicts(content: string, items: VerifyItem[]): Verdict[] {
  const wanted = new Set(items.map((i) => i.id));
  return listOf(answerJson(content).verdicts, 'verdicts').map((entry, i): Verdict => {
    const path = `verdicts[${i}]`;
    const id = object(entry) ? textOf(entry.id) : null;
    if (!object(entry) || !id || !wanted.has(id)) {
      throw new AnswerError(`${path}.id is not one of the items`);
    }
    if (entry.verdict === 'confirmed') return { id, verdict: 'confirmed' };
    if (entry.verdict === 'unresolved') {
      return { id, verdict: 'unresolved', note: textOf(entry.note) ?? '' };
    }
    const [label, value] = [textOf(entry.label), textOf(entry.value)];
    if (entry.verdict !== 'corrected' || !label || !value) {
      throw new AnswerError(
        `${path} must be confirmed, unresolved, or corrected with label and value`,
      );
    }
    return { id, verdict: 'corrected', label, value, unit: textOf(entry.unit) };
  });
}
