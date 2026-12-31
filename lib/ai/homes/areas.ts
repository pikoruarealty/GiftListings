/**
 * What a printed area row is, and its square feet. A model copies; code decides (PropCompare's
 * rule): the basis comes from the label and every figure is converted once, from its printed unit.
 */

export interface AreaRow {
  label: string;
  value: string;
  valueMax?: string | null;
  unit: string | null;
  page: number;
}

/**
 * `rera` is carpet with balcony (and wash) added, as "RERA carpet + balcony + wash"; `unstated`
 * is a size of the home that says no kind, as "AREA - 368 SQ FTS + BALCONY".
 */
export type AreaBasis =
  'carpet' | 'rera' | 'super' | 'built' | 'unstated' | 'balcony' | 'terrace' | 'wash';

export function basisOf(label: string): AreaBasis | null {
  const l = label.toLowerCase();
  const carpet = /carpet/.test(l);
  const added = /balcony|verandah|veranda|wash|utility|terrace/.test(l);
  if ((carpet && added) || (/total/.test(l) && /rera/.test(l))) return 'rera';
  if (carpet) return 'carpet';
  if (/super|saleable|salable|\bs\.?\s?b\.?\s?a\b|\bsba\b/.test(l)) return 'super';
  if (/built/.test(l)) return 'built';
  // "AREA + BALCONY" is the home's size with a balcony beside it, not the balcony's.
  if (/^\W*(unit\s+|apartment\s+|flat\s+)?(area|size)/.test(l)) return 'unstated';
  if (/terrace/.test(l)) return 'terrace';
  if (/balcony|verandah|veranda/.test(l)) return 'balcony';
  if (/wash|utility/.test(l)) return 'wash';
  // A figure labelled with the home's own name ("2BHK", "Studio") is its size.
  return /area|size|bhk|studio|penthouse|duplex/.test(l) ? 'unstated' : null;
}

const SQFT_PER: [RegExp, number][] = [
  [/sq\.?\s*(ft|feet|fts)\b|sq\.?ft|\bsft\b|square\s*f/i, 1],
  [/sq\.?\s*m(t|tr|trs|ts|eter|etre)?s?\b|sqm|\bsmt\b|square\s*met/i, 10.7639],
  [/sq\.?\s*(yd|yard)s?\b|square\s*yard/i, 9],
];

/** Square feet from a printed figure and unit; null where either cannot be read. */
export function toSqft(value: string, unit: string | null): number | null {
  const figure = Number(value.replace(/,/g, '').trim());
  const rate = unit ? SQFT_PER.find(([pattern]) => pattern.test(unit))?.[1] : undefined;
  if (!rate || !Number.isFinite(figure) || figure <= 0) return null;
  const sqft = Math.round(figure * rate);
  return sqft >= 10 && sqft <= 200_000 ? sqft : null;
}
