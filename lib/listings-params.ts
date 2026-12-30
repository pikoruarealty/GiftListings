import type {
  CommuteQuery,
  Mode,
  OfferMode,
  Place,
  ProjectQuery,
  SortKey,
  Stage,
  TravelMode,
  UnitKind,
} from '@/data/types';
import { SEARCH_AREA } from '@/lib/config/maps';
import { isFeature, type Feature } from '@/lib/match/features';
import { isHandover, type Handover } from '@/lib/match/handover';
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
  'restaurant',
  'hospitality_unit',
];
const SORTS: SortKey[] = ['relevance', 'newest', 'price_asc', 'price_desc', 'possession'];
export const TRAVEL_MODES: TravelMode[] = ['drive', 'walk'];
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

/** A commute place from the URL: "lat,lng" inside the area routes are asked for. */
function placeFrom(at: string | undefined, name: string | undefined): Place | undefined {
  const [lat, lng, extra] = (at ?? '').split(',').map(Number);
  const { west, south, east, north } = SEARCH_AREA;
  if (extra !== undefined || !(lat! >= south && lat! <= north && lng! >= west && lng! <= east)) {
    return undefined;
  }
  return { lat: lat!, lng: lng!, name: name?.trim().slice(0, 80) || 'the chosen place' };
}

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
  /** The size may be made up of units on one floor. */
  oneFloor?: boolean;
  handover?: Handover;
  possessionYear?: number;
  amenityIds: string[];
  /** Amenities by kind (lib/match/features), as a typed search or the popup asks for them. */
  features: Feature[];
  reraOnly: boolean;
  withPhotos: boolean;
  maxMetroKm?: number;
  commute?: CommuteQuery;
  sort: SortKey;
  page: number;
  /** The typed search these filters came from, to show in the search box. Filters nothing. */
  asked?: string;
}

export function parseListingsParams(raw: RawParams): ListingsParams {
  const mode = parseMode(first(raw.mode));
  const zone = first(raw.zone);
  const sort = first(raw.sort) as SortKey;
  const year = num(raw.possession);
  const to = placeFrom(first(raw.commuteTo), first(raw.commuteName));
  const travelMode = first(raw.commuteBy) as TravelMode;
  const fit = first(raw.fit);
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
    oneFloor: first(raw.floor) === '1' || undefined,
    handover: isHandover(fit) ? fit : undefined,
    possessionYear: year && year >= 2000 && year <= 2100 ? Math.floor(year) : undefined,
    amenityIds: list(raw.amenity),
    features: [...new Set(list(raw.has).filter(isFeature))],
    reraOnly: first(raw.rera) === '1',
    withPhotos: first(raw.photos) === '1',
    maxMetroKm: num(raw.metro),
    commute: to
      ? {
          to,
          travelMode: TRAVEL_MODES.includes(travelMode) ? travelMode : 'drive',
          maxMinutes,
        }
      : undefined,
    asked: first(raw.asked)?.trim().slice(0, 200) || undefined,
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
    areaAcrossFloor: p.oneFloor,
    handover: p.handover,
    possessionBy: p.possessionYear ? `${p.possessionYear}-12-31` : undefined,
    amenityIds: p.amenityIds.length ? p.amenityIds : undefined,
    features: p.features.length ? p.features : undefined,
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
    floor: p.oneFloor ? '1' : undefined,
    fit: p.handover,
    possession: p.possessionYear ? String(p.possessionYear) : undefined,
    amenity: p.amenityIds.join(',') || undefined,
    has: p.features.join(',') || undefined,
    rera: p.reraOnly ? '1' : undefined,
    photos: p.withPhotos ? '1' : undefined,
    metro: p.maxMetroKm ? String(p.maxMetroKm) : undefined,
    commuteTo: p.commute && `${p.commute.to.lat.toFixed(5)},${p.commute.to.lng.toFixed(5)}`,
    commuteName: p.commute?.to.name,
    commuteBy: p.commute && p.commute.travelMode !== 'drive' ? p.commute.travelMode : undefined,
    commuteMax: p.commute?.maxMinutes ? String(p.commute.maxMinutes) : undefined,
    sort: p.sort === 'relevance' ? undefined : p.sort,
    asked: p.asked,
  };
  const merged: Record<string, string | undefined> = { ...base, ...patch };
  for (const [k, v] of Object.entries(merged)) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `/listings?${s}` : '/listings';
}

/** The same answers as an address on the requirements page, which starts on the commercial side. */
export function requirementsHref(
  p: ListingsParams,
  patch: Partial<Record<string, string | undefined>> = {},
): string {
  const query = new URLSearchParams(listingsHref(p, patch).split('?')[1]);
  query.set('mode', p.mode);
  return `/requirements?${query}`;
}
