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
import type { ProjectType, UnitKind } from '@/data/types';

const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_MODEL = 'anthropic/claude-sonnet-5.6';
/** The model takes the PDF itself; past this the request is refused. */
const MAX_BYTES = 30 * 1024 * 1024;

const HOMES: UnitKind[] = ['apartment', 'penthouse'];
const WORKPLACES: UnitKind[] = [
  'office',
  'full_floor_plate',
  'coworking_managed',
  'retail_showroom',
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
  page: number | null;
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
  /** What the reader could not settle: shown to the reviewer. */
  doubts: string[];
  /** US dollars, as OpenRouter reports it. */
  cost: number | null;
}

const HOME_UNITS = `A unit is a whole home with its own front door; a room, a floor plan of the whole floor or a key plan is not one. Homes are one type only when their layouts and every printed size match (or mirror). "bedrooms" is the number the brochure states (3 for "3 BHK"), else null. "label" is the name printed for that home type, such as "3 BHK Type A".`;
const WORK_UNITS = `A unit is an office, shop, showroom or whole floor a business can take. List the types or size ranges the brochure prints, not every unit number. A table of sizes by floor gives one row per distinct use and size range. "label" is what the brochure calls it, such as "Office" or "Ground floor shop".`;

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
   "superBuiltUp": {"min": number, "max": number|null, "unit": string}|null, "page": number}],
 "doubts": string[] (at most 8: anything unreadable, contradictory or possibly wrong, with its page)}

Rules:
- The brochure is the only source. Copy what is printed; never fill a gap from what is usual, from counting or from another building.
- Sizes exactly as printed, with the printed unit ("sq ft", "sq m", "sq yd"). Never convert, round or add up room sizes. "carpet" is only an area the brochure calls carpet (or RERA carpet); an area called saleable, super built-up or just "area" goes in "superBuiltUp". One row covering several sizes gives the smallest as "min" and the largest as "max".
- ${type === 'residential' ? HOME_UNITS : type === 'mixed' ? `${HOME_UNITS} ${WORK_UNITS}` : WORK_UNITS}
- Read the plans and tables drawn as pictures, not only the text.
- A heading printed over several units is not one unit's name.
- Amenities are facilities only: not gates, ducts, shafts, parking numbers or nearby places.
${amenityNames.length ? `- When an amenity is one of these, use this name: ${amenityNames.join(', ')}.\n` : ''}- Never include prices, rents, rates, payment plans, tax, stamp duty, returns, investment claims, "upcoming" infrastructure, phone numbers, email addresses or websites.`;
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
function sqft(value: unknown, unit: unknown): number | null {
  const known = parseAreaUnit(unit);
  const n = Number(value);
  if (!known || !Number.isFinite(n)) return null;
  const converted = Math.round(areaToSqft(n, known));
  return converted >= 50 && converted <= 200_000 ? converted : null;
}

export function cleanReading(raw: unknown, type: ProjectType): Reading {
  const data = record(raw) ?? {};
  const kinds = unitKindsFor(type);
  const doubts = list(data.doubts, 8, 240);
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
            Number.isInteger(bedrooms) &&
            bedrooms > 0 &&
            bedrooms < 10
              ? bedrooms
              : null,
          areaSqft,
          areaMaxSqft: max && max > areaSqft ? max : null,
          superBuiltUpSqft,
          areaBasis: carpetSqft ? 'carpet' : 'not_stated',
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
    doubts,
    cost: null,
  };
}

export const readingAvailable = (env: NodeJS.ProcessEnv = process.env) => !!env.OPENROUTER_API_KEY;

export async function readBrochure(
  pdf: Uint8Array,
  type: ProjectType,
  env: NodeJS.ProcessEnv = process.env,
  amenityNames: string[] = [],
): Promise<{ reading: Reading; model: string }> {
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
            { type: 'text', text: promptFor(type, amenityNames) },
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
    const reading = cleanReading(JSON.parse(json), type);
    return { reading: { ...reading, cost: body.usage?.cost ?? null }, model };
  } catch {
    throw new InputError('The AI answer could not be read. Try again.');
  }
}
