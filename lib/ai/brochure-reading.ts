/**
 * Asks a model (through OpenRouter, paid) what a brochure says, and cleans the answer. The
 * result is only ever a suggestion for an admin to tick: nothing is published from it.
 */
import { InputError } from '@/lib/admin-input';
import type { UnitKind } from '@/data/types';

const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_MODEL = 'anthropic/claude-sonnet-5';
const KINDS: UnitKind[] = [
  'apartment',
  'penthouse',
  'office',
  'full_floor_plate',
  'coworking_managed',
  'retail_showroom',
  'hospitality_unit',
];

export interface ReadUnit {
  label: string;
  unitKind: UnitKind;
  bedrooms: number | null;
  carpetSqft: number;
  superBuiltUpSqft: number | null;
}

export interface Reading {
  overview: string;
  highlights: string[];
  amenities: string[];
  specifications: { title: string; lines: string[] }[];
  units: ReadUnit[];
}

const PROMPT = `This is a property developer's brochure for a building in GIFT City, India.
Answer with JSON only:
{"overview": string (2 plain sentences of fact, no praise),
 "highlights": string[] (at most 6 short facts about the building),
 "amenities": string[] (names of shared facilities),
 "specifications": [{"title": string, "lines": string[]}],
 "units": [{"label": string, "unitKind": "apartment"|"penthouse"|"office"|"full_floor_plate"|"coworking_managed"|"retail_showroom"|"hospitality_unit", "bedrooms": number|null, "carpetSqft": number, "superBuiltUpSqft": number|null}]}
Use only what the brochure states. Leave a list empty rather than guess. Include a unit only if its
carpet area is printed. Never include prices, rents, tax, stamp duty, returns, investment claims,
"upcoming" infrastructure, phone numbers, email addresses or websites.`;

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
const size = (v: unknown): number | null => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 50 && n <= 200_000 ? Math.round(n) : null;
};

export function cleanReading(raw: unknown): Reading {
  const data = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const rows = (v: unknown) =>
    (Array.isArray(v) ? v : []).filter(
      (x): x is Record<string, unknown> => !!x && typeof x === 'object',
    );
  return {
    overview: clip(data.overview, 600),
    highlights: list(data.highlights, 6, 120),
    amenities: list(data.amenities, 40, 60),
    specifications: rows(data.specifications)
      .map((g) => ({ title: clip(g.title, 60), lines: list(g.lines, 20, 160) }))
      .filter((g) => g.title && g.lines.length)
      .slice(0, 10),
    units: rows(data.units)
      .flatMap((u): ReadUnit[] => {
        const carpetSqft = size(u.carpetSqft);
        const label = clip(u.label, 60);
        if (!carpetSqft || !label || !KINDS.includes(u.unitKind as UnitKind)) return [];
        const bedrooms = Number(u.bedrooms);
        return [
          {
            label,
            unitKind: u.unitKind as UnitKind,
            bedrooms: Number.isInteger(bedrooms) && bedrooms > 0 && bedrooms < 10 ? bedrooms : null,
            carpetSqft,
            superBuiltUpSqft: size(u.superBuiltUpSqft),
          },
        ];
      })
      .slice(0, 30),
  };
}

export const readingAvailable = (env: NodeJS.ProcessEnv = process.env) => !!env.OPENROUTER_API_KEY;

export async function readBrochure(
  pdf: Uint8Array,
  env: NodeJS.ProcessEnv = process.env,
): Promise<{ reading: Reading; model: string }> {
  if (!env.OPENROUTER_API_KEY) throw new InputError('Set OPENROUTER_API_KEY to read brochures.');
  const model = env.OPENROUTER_BROCHURE_MODEL || DEFAULT_MODEL;
  const response = await fetch(env.OPENROUTER_ENDPOINT || ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      max_tokens: 16_000,
      temperature: 0,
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
            { type: 'text', text: PROMPT },
          ],
        },
      ],
      plugins: [{ id: 'file-parser', pdf: { engine: 'native' } }],
      response_format: { type: 'json_object' },
    }),
    signal: AbortSignal.timeout(180_000),
  }).catch(() => null);
  if (!response?.ok) {
    throw new InputError(
      `The AI service did not answer${response ? ` (${response.status})` : ''}. Try again later.`,
    );
  }
  const body = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  const content = body.choices?.[0]?.message?.content ?? '';
  // Some models wrap the JSON in a code fence despite being asked not to.
  const json = content.slice(content.indexOf('{'), content.lastIndexOf('}') + 1);
  try {
    return { reading: cleanReading(JSON.parse(json)), model };
  } catch {
    throw new InputError('The AI answer could not be read. Try again.');
  }
}
