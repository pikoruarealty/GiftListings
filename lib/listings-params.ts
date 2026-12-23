import type {
  Mode,
  OfferMode,
  ProjectQuery,
  SortKey,
  Stage,
  TimeOfDay,
  TravelMode,
  UnitKind,
} from '@/data/types';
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
export const TRAVEL_MODES: TravelMode[] = ['drive', 'two_wheeler', 'transit', 'walk'];
export const TIMES_OF_DAY: TimeOfDay[] = ['now', 'morning_peak', 'evening_peak', 'off_peak'];
export const COMMUTE_LIMITS = [15, 30, 45, 60] as const;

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
  blockSlugs: string[];
  developerSlug?: string;
  zone?: 'sez' | 'dta';
  minPriceInr?: number;
  maxPriceInr?: number;
  minAreaSqft?: number;
  maxAreaSqft?: number;
  possessionYear?: number;
  amenityIds: string[];
  reraOnly: boolean;
  withPhotos: boolean;
  maxMetroKm?: number;
  commute?: {
    destinationId: string;
    travelMode: TravelMode;
    timeOfDay: TimeOfDay;
    maxMinutes?: number;
  };
  sort: SortKey;
  page: number;
}

export function parseListingsParams(raw: RawParams): ListingsParams {
  const mode = parseMode(first(raw.mode));
  const zone = first(raw.zone);
  const sort = first(raw.sort) as SortKey;
  const year = num(raw.possession);
  const destinationId = first(raw.commuteTo);
  const travelMode = first(raw.commuteBy) as TravelMode;
  const timeOfDay = first(raw.commuteAt) as TimeOfDay;
  const maxMinutes = num(raw.commuteMax);
  return {
    mode,
    offer: parseOfferMode(first(raw.offer), mode),
    q: first(raw.q)?.trim() || undefined,
    stages: list(raw.stage).filter((s): s is Stage => STAGES.includes(s as Stage)),
    bedrooms: list(raw.bedrooms)
      .map(Number)
      .filter((n) => Number.isInteger(n) && n > 0 && n < 10),
    kinds: list(raw.kind).filter((k): k is UnitKind => KINDS.includes(k as UnitKind)),
    blockSlugs: list(raw.block),
    developerSlug: first(raw.developer) || undefined,
    // SEZ/DTA is a Commercial-mode filter only.
    zone: mode === 'commercial' && (zone === 'sez' || zone === 'dta') ? zone : undefined,
    minPriceInr: num(raw.minPrice),
    maxPriceInr: num(raw.maxPrice),
    minAreaSqft: num(raw.minArea),
    maxAreaSqft: num(raw.maxArea),
    possessionYear: year && year >= 2000 && year <= 2100 ? Math.floor(year) : undefined,
    amenityIds: list(raw.amenity),
    reraOnly: first(raw.rera) === '1',
    withPhotos: first(raw.photos) === '1',
    maxMetroKm: num(raw.metro),
    commute: destinationId
      ? {
          destinationId,
          travelMode: TRAVEL_MODES.includes(travelMode) ? travelMode : 'drive',
          timeOfDay: TIMES_OF_DAY.includes(timeOfDay) ? timeOfDay : 'now',
          maxMinutes,
        }
      : undefined,
    sort: SORTS.includes(sort) ? sort : 'relevance',
    page: Math.max(1, Math.floor(num(raw.page) ?? 1)),
  };
}

/** `ids` are the block and developer ids the page resolved from the URL slugs. */
export function toProjectQuery(
  p: ListingsParams,
  ids: { blockIds?: string[]; developerId?: string } = {},
): ProjectQuery {
  return {
    mode: p.mode,
    offerMode: p.offer,
    text: p.q,
    stages: p.stages.length ? p.stages : undefined,
    bedrooms: p.bedrooms.length ? p.bedrooms : undefined,
    unitKinds: p.kinds.length ? p.kinds : undefined,
    blockIds: ids.blockIds?.length ? ids.blockIds : undefined,
    developerId: ids.developerId,
    regZone: p.zone,
    priceMinInr: p.minPriceInr,
    priceMaxInr: p.maxPriceInr,
    areaMinSqft: p.minAreaSqft,
    areaMaxSqft: p.maxAreaSqft,
    possessionBy: p.possessionYear ? `${p.possessionYear}-12-31` : undefined,
    amenityIds: p.amenityIds.length ? p.amenityIds : undefined,
    reraOnly: p.reraOnly || undefined,
    withPhotos: p.withPhotos || undefined,
    maxMetroKm: p.maxMetroKm,
    commute: p.commute,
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
    block: p.blockSlugs.join(',') || undefined,
    developer: p.developerSlug,
    zone: p.zone,
    minPrice: p.minPriceInr ? String(p.minPriceInr) : undefined,
    maxPrice: p.maxPriceInr ? String(p.maxPriceInr) : undefined,
    minArea: p.minAreaSqft ? String(p.minAreaSqft) : undefined,
    maxArea: p.maxAreaSqft ? String(p.maxAreaSqft) : undefined,
    possession: p.possessionYear ? String(p.possessionYear) : undefined,
    amenity: p.amenityIds.join(',') || undefined,
    rera: p.reraOnly ? '1' : undefined,
    photos: p.withPhotos ? '1' : undefined,
    metro: p.maxMetroKm ? String(p.maxMetroKm) : undefined,
    commuteTo: p.commute?.destinationId,
    commuteBy: p.commute && p.commute.travelMode !== 'drive' ? p.commute.travelMode : undefined,
    commuteAt: p.commute && p.commute.timeOfDay !== 'now' ? p.commute.timeOfDay : undefined,
    commuteMax: p.commute?.maxMinutes ? String(p.commute.maxMinutes) : undefined,
    sort: p.sort === 'relevance' ? undefined : p.sort,
  };
  const merged: Record<string, string | undefined> = { ...base, ...patch };
  for (const [k, v] of Object.entries(merged)) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `/listings?${s}` : '/listings';
}
