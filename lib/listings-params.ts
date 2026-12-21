import type { Mode, OfferMode, ProjectQuery, SortKey, Stage, UnitKind } from '@/data/types';
import { parseMode, parseOfferMode } from '@/lib/rules';

/** Raw Next searchParams, as strings. */
export type RawParams = Record<string, string | string[] | undefined>;

const STAGES: Stage[] = ['upcoming', 'new_launch', 'under_construction', 'ready_to_move'];
const KINDS: UnitKind[] = [
  'apartment',
  'penthouse',
  'office',
  'full_floor_plate',
  'coworking_managed',
  'retail_showroom',
  'hospitality_unit',
];
const SORTS: SortKey[] = ['relevance', 'newest', 'price_asc', 'price_desc', 'possession'];

const first = (v: string | string[] | undefined): string | undefined =>
  Array.isArray(v) ? v[0] : v;
const list = (v: string | string[] | undefined): string[] =>
  (first(v) ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
const num = (v: string | string[] | undefined): number | undefined => {
  const n = Number(first(v));
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

/** The URL is the single source of truth for listing filters. */
export interface ListingsParams {
  mode: Mode;
  offer?: OfferMode;
  q?: string;
  stages: Stage[];
  bedrooms: number[];
  kinds: UnitKind[];
  blockSlug?: string;
  zone?: 'sez' | 'dta';
  minPriceInr?: number;
  maxPriceInr?: number;
  sort: SortKey;
  page: number;
}

export function parseListingsParams(raw: RawParams): ListingsParams {
  const mode = parseMode(first(raw.mode));
  const zone = first(raw.zone);
  const sort = first(raw.sort) as SortKey;
  return {
    mode,
    offer: parseOfferMode(first(raw.offer), mode),
    q: first(raw.q)?.trim() || undefined,
    stages: list(raw.stage).filter((s): s is Stage => STAGES.includes(s as Stage)),
    bedrooms: list(raw.bedrooms)
      .map(Number)
      .filter((n) => Number.isInteger(n) && n > 0 && n < 10),
    kinds: list(raw.kind).filter((k): k is UnitKind => KINDS.includes(k as UnitKind)),
    blockSlug: first(raw.block) || undefined,
    // SEZ/DTA is a Commercial-mode filter only.
    zone: mode === 'commercial' && (zone === 'sez' || zone === 'dta') ? zone : undefined,
    minPriceInr: num(raw.minPrice),
    maxPriceInr: num(raw.maxPrice),
    sort: SORTS.includes(sort) ? sort : 'relevance',
    page: Math.max(1, Math.floor(num(raw.page) ?? 1)),
  };
}

export function toProjectQuery(p: ListingsParams, blockId?: string): ProjectQuery {
  return {
    mode: p.mode,
    offerMode: p.offer,
    text: p.q,
    stages: p.stages.length ? p.stages : undefined,
    bedrooms: p.bedrooms.length ? p.bedrooms : undefined,
    unitKinds: p.kinds.length ? p.kinds : undefined,
    blockIds: blockId ? [blockId] : undefined,
    regZone: p.zone,
    priceMinInr: p.minPriceInr,
    priceMaxInr: p.maxPriceInr,
    sort: p.sort,
    page: p.page,
    pageSize: 12,
  };
}

/** Build a /listings URL from params, omitting defaults. `patch` replaces keys (undefined removes). */
export function listingsHref(
  p: ListingsParams,
  patch: Partial<Record<string, string | undefined>> = {},
): string {
  const q = new URLSearchParams();
  const base: Record<string, string | undefined> = {
    mode: p.mode === 'commercial' ? 'commercial' : undefined,
    offer: p.offer,
    q: p.q,
    stage: p.stages.join(',') || undefined,
    bedrooms: p.bedrooms.join(',') || undefined,
    kind: p.kinds.join(',') || undefined,
    block: p.blockSlug,
    zone: p.zone,
    minPrice: p.minPriceInr ? String(p.minPriceInr) : undefined,
    maxPrice: p.maxPriceInr ? String(p.maxPriceInr) : undefined,
    sort: p.sort === 'relevance' ? undefined : p.sort,
  };
  const merged: Record<string, string | undefined> = { ...base, ...patch };
  for (const [k, v] of Object.entries(merged)) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `/listings?${s}` : '/listings';
}
