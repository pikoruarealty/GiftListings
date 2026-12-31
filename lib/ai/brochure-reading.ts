/**
 * Asks a model (through OpenRouter, paid) what a brochure says, and cleans the answer. The
 * result is only ever a suggestion for an admin to tick: nothing is published from it.
 *
 * What is asked depends on the property type (homes, offices and shops, or both). The reading
 * rules are a short form of PropCompare's: copy what is printed, convert in code, say what is
 * in doubt, never read a price.
 */
import { InputError } from '@/lib/admin-input';
import { cleanFacts, factsFor, type ProjectFacts } from '@/lib/config/project-facts';
import { areaToSqft, parseAreaUnit } from '@/lib/units/measurements';
import { floorLabel, joinFloors } from '@/lib/floors';
import { floorLevel } from '@/lib/rera/floor';
import type { FloorAreaBasis, ProjectType, UnitKind } from '@/data/types';

const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
export const DEFAULT_MODEL = 'anthropic/claude-sonnet-5.6';
/** The model takes the PDF itself; past this the request is refused. */
const MAX_BYTES = 30 * 1024 * 1024;

const HOMES: UnitKind[] = ['apartment', 'penthouse'];
const WORKPLACES: UnitKind[] = [
  'office',
  'full_floor_plate',
  'coworking_managed',
  'retail_showroom',
  'restaurant',
  'hospitality_unit',
];
export const unitKindsFor = (type: ProjectType): UnitKind[] =>
  type === 'residential' ? HOMES : type === 'mixed' ? [...HOMES, ...WORKPLACES] : WORKPLACES;

export interface ReadUnit {
  label: string;
  unitKind: UnitKind;
  bedrooms: number | null;
  /** The smallest, when the brochure gives a range. */
  areaSqft: number;
  areaMaxSqft: number | null;
  superBuiltUpSqft: number | null;
  /** 'not_stated' when the only size printed is not called carpet area. */
  areaBasis: 'carpet' | 'not_stated';
  /** A home's exclusive balcony, veranda or terrace area, where printed. */
  balconySqft?: number | null;
  /** The printed "RERA carpet + balcony + wash", kept apart from the carpet area. */
  reraSqft?: number | null;
  /** The flats the plan is marked for, as "A-3302". */
  flats?: string[];
  duplex?: boolean;
  page: number | null;
}

/** One floor, or a run of like floors, with one use. */
export interface ReadFloor {
  floorFrom: string;
  floorTo: string;
  unitKind: UnitKind;
  unitsPerFloor: number | null;
  /** The whole floor, only as printed, with the kind of area it is. */
  floorSqft: number | null;
  areaBasis: FloorAreaBasis | null;
  page: number | null;
}

export interface FloorReading {
  floors: ReadFloor[];
  /** The floors as the model gave them, so a line the clean-up drops can be looked at. */
  given: unknown[];
  doubts: string[];
  /** US dollars, as OpenRouter reports it. */
  cost: number | null;
}

export interface Reading {
  /** The name the brochure prints, to catch a wrong file. */
  projectName: string;
  reraNumbers: string[];
  overview: string;
  highlights: string[];
  amenities: string[];
  specifications: { title: string; lines: string[] }[];
  facts: ProjectFacts;
  units: ReadUnit[];
  /** Commercial and mixed buildings. Readings kept from before floors were asked for have none. */
  floors?: ReadFloor[];
  /** What the reader could not settle: shown to the reviewer. */
  doubts: string[];
  /** US dollars, as OpenRouter reports it. */
  cost: number | null;
}

const HOME_UNITS = `A unit is a whole home with its own front door; a room, a floor plan of the whole floor or a key plan is not one. Homes are one type only when their layouts and every printed size match (or mirror). "bedrooms" is the number the brochure states (3 for "3 BHK", 1.5 for "1.5 BHK"); where it states none for a home, count the rooms its own floor plan labels as bedrooms; else null. "duplex" is true only where the brochure calls the home a duplex or draws it on two floors. "balcony" is the exclusive balcony, veranda or terrace area printed for that home, never one worked out from room sizes. "label" is the name printed for that home type, such as "3 BHK Type A".`;
const WORK_UNITS = `A unit is an office, shop, showroom or whole floor a business can take. List the types or size ranges the brochure prints, not every unit number. A table of sizes by floor gives one row per distinct use and size range. "label" is what the brochure calls it, such as "Office" or "Ground floor shop".`;

const FLOORS_SHAPE = `"floors": [{"from": string, "to": string, "use": "office"|"shop"|"showroom"|"restaurant"|"other",
   "unitsPerFloor": number|null,
   "wholeFloor": {"size": number, "unit": string, "kind": "carpet"|"built_up"|"super_built_up"|"not_stated"}|null, "page": number}]`;

const FLOORS_RULES = `- "floors": what is on which floor of offices, shops, showrooms and restaurants, read from the floor plans as well as the text. One entry for each floor, or run of floors with the same use and layout; "from" and "to" are floor labels as printed ("GF", "1", "12A"). A floor with two uses has an entry for each. Leave out floors of homes, parking and services.
- "unitsPerFloor" is how many separate units of that use one such floor has, only where a plan or the text shows it; 1 where the whole floor is one space. Else null.
- "wholeFloor" is the size of the entire floor (floor plate), only where the brochure prints that figure. Never add up unit sizes or measure a plan. "kind" is what the brochure calls it; "super_built_up" for saleable; "not_stated" when it only says area or floor plate.
- A cafeteria, canteen, food court or lounge the building provides for its own occupants is an amenity, not a restaurant: leave it out.
- A space on a plan that is not labelled gets no use: say so in "doubts" with its page.`;

const NEVER = `- Never include prices, rents, rates, payment plans, tax, stamp duty, returns, investment claims, "upcoming" infrastructure, phone numbers, email addresses or websites.`;

/** Floors alone, for a brochure whose details are already in the listing. */
export function floorsPromptFor(type: ProjectType): string {
  return `This is a property developer's brochure for a ${type === 'mixed' ? 'mixed-use building' : 'commercial building'} in GIFT City, India.
Answer with JSON only, no markdown:
{${FLOORS_SHAPE},
 "doubts": string[] (at most 8: anything unreadable, unlabelled, contradictory or possibly wrong about floors, with its page)}

Rules:
- The brochure is the only source. Copy what is printed; never fill a gap from what is usual, from counting other floors or from another building.
- Sizes exactly as printed, with the printed unit ("sq ft", "sq m", "sq yd"). Never convert or round.
${FLOORS_RULES}
${NEVER}`;
}

export function promptFor(type: ProjectType, amenityNames: string[] = []): string {
  const kinds = unitKindsFor(type);
  const what =
    type === 'residential'
      ? 'a residential building (homes)'
      : type === 'mixed'
        ? 'a mixed-use building (homes and shops or offices)'
        : 'a commercial building (offices and shops)';
  const facts = factsFor(type)
    .map((f) => `"${f.key}": ${f.ask}`)
    .join('; ');
  return `This is a property developer's brochure for ${what} in GIFT City, India.
Answer with JSON only, no markdown:
{"projectName": string,
 "reraNumbers": string[] (every RERA registration number printed, exactly as printed),
 "overview": string (2 or 3 plain sentences of fact about the building, no praise),
 "highlights": string[] (at most 6 short facts),
 "amenities": string[] (facilities people in the building use, every one the brochure lists),
 "specifications": [{"title": string, "lines": string[]}] (materials and fittings, by heading),
 "facts": {only the ones printed: ${facts}},
 "units": [{"label": string, "unitKind": ${kinds.map((k) => `"${k}"`).join('|')}, "bedrooms": number|null,
   "carpet": {"min": number, "max": number|null, "unit": string}|null,
   "superBuiltUp": {"min": number, "max": number|null, "unit": string}|null,
   "balcony": {"min": number, "unit": string}|null, "duplex": boolean, "page": number}],${type === 'residential' ? '' : `\n ${FLOORS_SHAPE},`}
 "doubts": string[] (at most 8: anything unreadable, contradictory or possibly wrong, with its page)}

Rules:
- The brochure is the only source. Copy what is printed; never fill a gap from what is usual, from counting (bedrooms drawn on a home's own plan excepted) or from another building.
- Sizes exactly as printed, with the printed unit ("sq ft", "sq m", "sq yd"). Never convert, round or add up room sizes. "carpet" is only an area the brochure calls carpet (or RERA carpet); an area called saleable, super built-up or just "area" goes in "superBuiltUp". One row covering several sizes gives the smallest as "min" and the largest as "max".
- ${type === 'residential' ? HOME_UNITS : type === 'mixed' ? `${HOME_UNITS} ${WORK_UNITS}` : WORK_UNITS}
- Read the plans and tables drawn as pictures, not only the text.
- A heading printed over several units is not one unit's name.
- Amenities are facilities only: not gates, ducts, shafts, parking numbers or nearby places.
${amenityNames.length ? `- When an amenity is one of these, use this name: ${amenityNames.join(', ')}.\n` : ''}${type === 'residential' ? '' : `${FLOORS_RULES}\n`}${NEVER}`;
}

/** Claims the site must not repeat, and contact details. */
const BANNED =
  /tax|stamp\s*duty|\bgst\b|yield|return on|appreciat|invest|upcoming|freehold|₹|\brs\.?\s*\d|@|www\.|https?:|(?:\d[\s().-]*){10,}/i;

const clip = (v: unknown, max: number): string => {
  const text = typeof v === 'string' ? v.trim().slice(0, max) : '';
  return BANNED.test(text) ? '' : text;
};
const list = (v: unknown, count: number, max: number): string[] =>
  (Array.isArray(v) ? v : [])
    .map((x) => clip(x, max))
    .filter(Boolean)
    .slice(0, count);
const record = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
const rows = (v: unknown) =>
  (Array.isArray(v) ? v : []).map(record).filter((x): x is Record<string, unknown> => !!x);

/** A printed size in square feet, or null when it has no unit we know or is not believable. */
function sqft(value: unknown, unit: unknown, most = 200_000, least = 50): number | null {
  const known = parseAreaUnit(unit);
  const n = Number(value);
  if (!known || !Number.isFinite(n)) return null;
  const converted = Math.round(areaToSqft(n, known));
  return converted >= least && converted <= most ? converted : null;
}

const FLOOR_USES: Record<string, UnitKind> = {
  office: 'office',
  shop: 'retail_showroom',
  showroom: 'retail_showroom',
  restaurant: 'restaurant',
};

const BASES: FloorAreaBasis[] = ['carpet', 'built_up', 'super_built_up', 'not_stated'];

export function cleanFloors(raw: unknown, doubts: string[]): ReadFloor[] {
  const read = rows(raw).flatMap((f): ReadFloor[] => {
    const from = floorLabel(f.from);
    const to = floorLabel(f.to ?? f.from);
    const page = Number.isInteger(Number(f.page)) && Number(f.page) > 0 ? Number(f.page) : null;
    const where = page ? ` (page ${page})` : '';
    if (!from || !to) {
      const said = [...new Set([f.from, f.to].map((v) => String(v ?? '').slice(0, 40)))];
      doubts.push(`Floor "${said.join('" to "')}"${where}: the number is not clear, so left out.`);
      return [];
    }
    const unitKind = FLOOR_USES[String(f.use)];
    if (!unitKind) {
      const use = String(f.use ?? '').slice(0, 40);
      doubts.push(
        `Floor ${from}${where}: "${use}" is not office, shop or restaurant, so left out.`,
      );
      return [];
    }
    const count = Number(f.unitsPerFloor);
    const whole = record(f.wholeFloor);
    const floorSqft = whole ? sqft(whole.size, whole.unit, 1_000_000) : null;
    const basis = String(whole?.kind) as FloorAreaBasis;
    const [floorFrom, floorTo] = floorLevel(from) <= floorLevel(to) ? [from, to] : [to, from];
    return [
      {
        floorFrom,
        floorTo,
        unitKind,
        unitsPerFloor: Number.isInteger(count) && count > 0 && count <= 200 ? count : null,
        floorSqft,
        areaBasis: floorSqft ? (BASES.includes(basis) ? basis : 'not_stated') : null,
        page,
      },
    ];
  });
  return joinFloors(read).slice(0, 60);
}

export function cleanReading(raw: unknown, type: ProjectType): Reading {
  const data = record(raw) ?? {};
  const kinds = unitKindsFor(type);
  const doubts = list(data.doubts, 8, 240);
  // Only homes: a balcony beside an office says nothing the listing uses.
  const balconyOf = (u: Record<string, unknown>) => {
    const printed = HOMES.includes(u.unitKind as UnitKind) ? record(u.balcony) : null;
    // A small home's balcony is often under the least a room to let would be.
    const size = printed ? sqft(printed.min, printed.unit, 10_000, 10) : null;
    return size ? { balconySqft: size } : {};
  };
  const units = rows(data.units)
    .flatMap((u): ReadUnit[] => {
      const label = clip(u.label, 60);
      if (!label || !kinds.includes(u.unitKind as UnitKind)) return [];
      const carpet = record(u.carpet);
      const built = record(u.superBuiltUp);
      const carpetSqft = carpet ? sqft(carpet.min, carpet.unit) : null;
      const superBuiltUpSqft = built ? sqft(built.min, built.unit) : null;
      const areaSqft = carpetSqft ?? superBuiltUpSqft;
      if (!areaSqft) {
        doubts.push(`${label}: no size with a unit we can read, so it is left out.`);
        return [];
      }
      const sized = carpetSqft ? carpet : built;
      const max = sized ? sqft(sized.max, sized.unit) : null;
      const bedrooms = Number(u.bedrooms);
      const page = Number(u.page);
      return [
        {
          label,
          unitKind: u.unitKind as UnitKind,
          bedrooms:
            HOMES.includes(u.unitKind as UnitKind) &&
            // Halves are real here: "1.5 BHK", "2.5 BHK".
            Number.isInteger(bedrooms * 2) &&
            bedrooms > 0 &&
            bedrooms < 10
              ? bedrooms
              : null,
          areaSqft,
          areaMaxSqft: max && max > areaSqft ? max : null,
          superBuiltUpSqft,
          areaBasis: carpetSqft ? 'carpet' : 'not_stated',
          ...balconyOf(u),
          ...(HOMES.includes(u.unitKind as UnitKind) && u.duplex === true ? { duplex: true } : {}),
          page: Number.isInteger(page) && page > 0 ? page : null,
        },
      ];
    })
    .slice(0, 40);

  return {
    projectName: clip(data.projectName, 120),
    reraNumbers: list(data.reraNumbers, 10, 120),
    overview: clip(data.overview, 600),
    highlights: list(data.highlights, 6, 120),
    amenities: list(data.amenities, 60, 60),
    specifications: rows(data.specifications)
      .map((g) => ({ title: clip(g.title, 60), lines: list(g.lines, 20, 160) }))
      .filter((g) => g.title && g.lines.length)
      .slice(0, 12),
    facts: cleanFacts(
      Object.fromEntries(
        Object.entries(record(data.facts) ?? {}).map(([k, v]) => [k, clip(String(v ?? ''), 80)]),
      ),
      type,
    ),
    units,
    floors: type === 'residential' ? [] : cleanFloors(data.floors, doubts),
    doubts,
    cost: null,
  };
}

export const readingAvailable = (env: NodeJS.ProcessEnv = process.env) => !!env.OPENROUTER_API_KEY;

/** Sends the PDF with a question and returns the JSON the model answered with. */
async function ask(
  pdf: Uint8Array,
  prompt: string,
  env: NodeJS.ProcessEnv,
): Promise<{ data: unknown; model: string; cost: number | null }> {
  if (!env.OPENROUTER_API_KEY) throw new InputError('Set OPENROUTER_API_KEY to read brochures.');
  if (pdf.byteLength > MAX_BYTES) {
    throw new InputError('That brochure is over 30 MB: remove pages or save it smaller first.');
  }
  const model = env.OPENROUTER_BROCHURE_MODEL || DEFAULT_MODEL;
  const response = await fetch(env.OPENROUTER_ENDPOINT || ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      max_tokens: 24_000,
      usage: { include: true },
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'file',
              file: {
                filename: 'brochure.pdf',
                file_data: `data:application/pdf;base64,${Buffer.from(pdf).toString('base64')}`,
              },
            },
            { type: 'text', text: prompt },
          ],
        },
      ],
      plugins: [{ id: 'file-parser', pdf: { engine: 'native' } }],
      response_format: { type: 'json_object' },
    }),
    signal: AbortSignal.timeout(480_000),
  }).catch(() => null);
  if (!response?.ok) {
    throw new InputError(
      `The AI service did not answer${response ? ` (${response.status})` : ''}. Try again later.`,
    );
  }
  const body = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
    usage?: { cost?: number };
  };
  const content = body.choices?.[0]?.message?.content ?? '';
  // Some models wrap the JSON in a code fence despite being asked not to.
  const json = content.slice(content.indexOf('{'), content.lastIndexOf('}') + 1);
  try {
    return { data: JSON.parse(json), model, cost: body.usage?.cost ?? null };
  } catch {
    throw new InputError('The AI answer could not be read. Try again.');
  }
}

export async function readBrochure(
  pdf: Uint8Array,
  type: ProjectType,
  env: NodeJS.ProcessEnv = process.env,
  amenityNames: string[] = [],
): Promise<{ reading: Reading; model: string }> {
  const { data, model, cost } = await ask(pdf, promptFor(type, amenityNames), env);
  return { reading: { ...cleanReading(data, type), cost }, model };
}

export async function readFloors(
  pdf: Uint8Array,
  type: ProjectType,
  env: NodeJS.ProcessEnv = process.env,
): Promise<{ reading: FloorReading; model: string }> {
  const { data, model, cost } = await ask(pdf, floorsPromptFor(type), env);
  const answer = record(data) ?? {};
  const doubts = list(answer.doubts, 8, 240);
  const given = Array.isArray(answer.floors) ? answer.floors.slice(0, 100) : [];
  return { reading: { floors: cleanFloors(given, doubts), given, doubts, cost }, model };
}
