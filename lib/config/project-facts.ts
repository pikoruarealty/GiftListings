/**
 * The building facts shown on a project page, by property type. One list: the admin form, the
 * brochure reader, GujRERA and the page all use it. A fact with no value is not shown.
 * `ask` is what the brochure reader is told to look for.
 */
import type { ProjectType } from '@/data/types';

export type FactSide = 'both' | 'residential' | 'commercial';

export const PROJECT_FACTS = [
  { key: 'towers', label: 'Towers', side: 'both', ask: 'number of towers or wings' },
  { key: 'floors', label: 'Floors', side: 'both', ask: 'floors as printed, such as "G+32"' },
  { key: 'basements', label: 'Basements', side: 'both', ask: 'number of basement levels' },
  { key: 'lifts', label: 'Lifts', side: 'both', ask: 'lifts, as printed' },
  { key: 'parking', label: 'Parking', side: 'both', ask: 'parking levels or spaces' },
  { key: 'power_backup', label: 'Power backup', side: 'both', ask: 'what has power backup' },
  {
    key: 'homes_per_floor',
    label: 'Homes per floor',
    side: 'residential',
    ask: 'homes on a typical floor',
  },
  {
    key: 'floor_plate',
    label: 'Typical floor plate',
    side: 'commercial',
    ask: 'area of one typical floor, with its printed unit',
  },
  {
    key: 'floor_height',
    label: 'Floor-to-floor height',
    side: 'commercial',
    ask: 'floor-to-floor or clear height, with its unit',
  },
  {
    key: 'fit_out',
    label: 'Handover condition',
    side: 'commercial',
    ask: 'bare shell, warm shell or fitted, only if stated',
  },
  {
    key: 'air_conditioning',
    label: 'Air conditioning',
    side: 'commercial',
    ask: 'type of air conditioning, such as district cooling',
  },
  {
    key: 'green_rating',
    label: 'Green rating',
    side: 'commercial',
    ask: 'LEED or IGBC rating, only if the brochure says it is awarded or pre-certified',
  },
] as const satisfies readonly { key: string; label: string; side: FactSide; ask: string }[];

export type FactKey = (typeof PROJECT_FACTS)[number]['key'];
export type ProjectFacts = Partial<Record<FactKey, string>>;

/** Which facts apply: homes, offices and shops, or both for a mixed-use project. */
export function factsFor(type: ProjectType) {
  if (type === 'mixed') return [...PROJECT_FACTS];
  const side: FactSide = type === 'residential' ? 'residential' : 'commercial';
  return PROJECT_FACTS.filter((f) => f.side === 'both' || f.side === side);
}

/** Only the facts that apply to this type, trimmed and short; anything else is dropped. */
export function cleanFacts(raw: unknown, type: ProjectType): ProjectFacts {
  const data = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out: ProjectFacts = {};
  for (const fact of factsFor(type)) {
    const value = data[fact.key];
    const text = typeof value === 'number' ? String(value) : value;
    if (typeof text === 'string' && text.trim()) out[fact.key] = text.trim().slice(0, 80);
  }
  return out;
}

/** The facts to show, in the list's order. */
export const factRows = (facts: ProjectFacts | undefined, type: ProjectType) =>
  factsFor(type).flatMap((f) => (facts?.[f.key] ? [{ ...f, value: facts[f.key]! }] : []));
