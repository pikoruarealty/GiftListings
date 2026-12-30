/**
 * The one matcher: how a project answers each thing a search asks for. Filters, the search box,
 * the requirement popup and (later) alerts and the assistant all go through it.
 *
 * A project matches when every point is met. The one exception is a price on request, which
 * stays in the results and is marked (user, 2026-12-26). Unit-level asks (offer, bedrooms, type,
 * size, budget) must all be met by the same unit: "3 BHK under 1.5 Cr" is one home, not two.
 */
import { featuresOf } from '@/lib/match/features';
import { handoversOf } from '@/lib/match/handover';
import { MODE_UNIT_KINDS } from '@/lib/search-options';
import type { MatchPoint, ProjectQuery } from '../types';
import { configsOf } from './assemble';
import type { Catalog } from './catalog';
import type { ConfigurationRow, FloorGroupRow, ProjectAmenityRow, ProjectRow } from './rows';
import { FIT_RANK, floorCarpet, spaceFor } from './space';

const WEIGHT: Record<MatchPoint['ask'], number> = {
  offer: 4,
  kind: 3,
  bedrooms: 3,
  budget: 3,
  developer: 3,
  block: 2,
  zone: 2,
  stage: 2,
  metro: 2,
  area: 2,
  handover: 1,
  possession: 1,
  amenity: 1,
  feature: 1,
  rera: 1,
  photos: 1,
};

/** How far off a miss can be and still count as near. */
const NEAR_BUDGET = 0.25;
const NEAR_METRO = 2;

export interface Assessment {
  points: MatchPoint[];
  /** Everything asked for is met, or is a price on request. */
  strict: boolean;
  /** 0 to 1: how much of what was asked for is met, for ordering the near misses. */
  score: number;
}

const passes = (point: MatchPoint) =>
  point.met === true || (point.met === null && point.ask === 'budget');

/** How far a size is from the range asked, as a share of the end it misses; 0 inside it. */
function sizeOff(point: Extract<MatchPoint, { ask: 'area' }>, query: ProjectQuery): number {
  const most = Math.max(point.largestSqft ?? 0, point.floorSqft ?? 0);
  const { areaMinSqft: min, areaMaxSqft: max } = query;
  if (min != null && most < min) return (min - most) / min;
  if (max != null && point.fromSqft != null && point.fromSqft > max) {
    return (point.fromSqft - max) / max;
  }
  return 0;
}

/** What a point is worth: all of it when met, a part when unknown or nearly met. */
function worth(point: MatchPoint, query: ProjectQuery): number {
  if (point.met === true) return 1;
  if (point.met === null) return point.ask === 'budget' ? 0.6 : 0.25;
  if (point.ask === 'bedrooms') {
    const off = point.have.flatMap((b) => point.wanted.map((w) => Math.abs(b - w)));
    return off.length && Math.min(...off) === 1 ? 0.4 : 0;
  }
  if (point.ask === 'budget' && point.fromInr != null && query.priceMaxInr != null) {
    return point.fromInr <= query.priceMaxInr * (1 + NEAR_BUDGET) ? 0.4 : 0;
  }
  // The nearer the size comes, the higher it ranks among the near misses.
  if (point.ask === 'area') {
    // A floor the owner may be asked about, though its size is not stated as carpet.
    if (point.fit?.kind === 'part') return 0.8;
    return 0.4 / (1 + sizeOff(point, query));
  }
  if (point.ask === 'metro' && point.km != null) {
    return point.km <= point.withinKm * NEAR_METRO ? 0.4 : 0;
  }
  return 0;
}

const scoreOf = (points: MatchPoint[], query: ProjectQuery): number => {
  const all = points.reduce((sum, p) => sum + WEIGHT[p.ask], 0);
  return all ? points.reduce((sum, p) => sum + WEIGHT[p.ask] * worth(p, query), 0) / all : 1;
};

/** Monthly amounts when renting or leasing, else the sale price. Null: on request. */
function unitPrice(u: ConfigurationRow, monthly: boolean): [number, number] | null {
  if (monthly) return u.rentMinInr == null ? null : [u.rentMinInr, u.rentMaxInr ?? u.rentMinInr];
  if (u.priceOnRequest || u.priceMinInr == null) return null;
  return [u.priceMinInr, u.priceMaxInr ?? u.priceMinInr];
}

const largest = (u: ConfigurationRow) => u.carpetAreaMaxSqft ?? u.carpetAreaSqft;

/** The unit-level asks, answered by one unit; `null` stands for a project that lists no units. */
function unitPoints(
  u: ConfigurationRow | null,
  all: ConfigurationRow[],
  query: ProjectQuery,
  floors: FloorGroupRow[],
): MatchPoint[] {
  const points: MatchPoint[] = [];
  const { offerMode: offer, bedrooms, unitKinds } = query;
  if (offer) points.push({ ask: 'offer', offer, met: u ? u.offerModes.includes(offer) : null });
  if (bedrooms?.length) {
    points.push({
      ask: 'bedrooms',
      wanted: bedrooms,
      have: [...new Set(all.flatMap((c) => (c.bedrooms == null ? [] : [c.bedrooms])))].sort(),
      met: u?.bedrooms == null ? null : bedrooms.includes(u.bedrooms),
    });
  }
  if (unitKinds?.length) {
    points.push({
      ask: 'kind',
      wanted: unitKinds,
      have: [...new Set(all.map((c) => c.unitKind))],
      met: u ? unitKinds.includes(u.unitKind) : null,
    });
  }
  if (query.areaMinSqft != null || query.areaMaxSqft != null) {
    const space = u
      ? spaceFor(
          { unitKind: u.unitKind, carpetSqft: u.carpetAreaSqft, largestSqft: largest(u) },
          floors,
          {
            minSqft: query.areaMinSqft ?? null,
            maxSqft: query.areaMaxSqft ?? null,
            together: !!query.areaAcrossFloor,
          },
        )
      : null;
    points.push({
      ask: 'area',
      fromSqft: u?.carpetAreaSqft || null,
      wantedSqft: query.areaMinSqft ?? null,
      largestSqft: u ? largest(u) || null : null,
      floorSqft: space?.floorSqft ?? null,
      fit: space?.fit ?? null,
      met: space ? space.met : null,
    });
  }
  if (query.priceMinInr != null || query.priceMaxInr != null) {
    const monthly = offer === 'rent' || offer === 'lease';
    const sold = u ? u.offerModes.includes(offer ?? 'buy') : null;
    const range = u && sold ? unitPrice(u, monthly) : null;
    points.push({
      ask: 'budget',
      monthly,
      fromInr: range?.[0] ?? null,
      met:
        sold === false
          ? false
          : range
            ? range[1] >= (query.priceMinInr ?? 0) &&
              range[0] <= (query.priceMaxInr ?? Number.MAX_SAFE_INTEGER)
            : null,
    });
  }
  return points;
}

/** The unit that answers best: one that passes outright before any higher-scoring near miss. */
function bestUnit(
  configs: ConfigurationRow[],
  query: ProjectQuery,
  floors: FloorGroupRow[],
): MatchPoint[] {
  if (!configs.length) return unitPoints(null, configs, query, floors);
  const tried = configs.map((u) => {
    const points = unitPoints(u, configs, query, floors);
    return { points, strict: points.every(passes), score: scoreOf(points, query) };
  });
  tried.sort(
    (a, b) =>
      Number(b.strict) - Number(a.strict) ||
      b.score - a.score ||
      fitRank(a.points) - fitRank(b.points),
  );
  return tried[0]!.points;
}

/** Where a project's space comes in the order of fits; 0 when no size was asked. */
export function fitRank(points: MatchPoint[]): number {
  const area = points.find((p) => p.ask === 'area');
  if (!area || area.ask !== 'area') return 0;
  return area.fit ? FIT_RANK[area.fit.kind] : Object.keys(FIT_RANK).length;
}

/**
 * A floor table can name a use that no unit type does (a restaurant floor, say). It stands in as
 * a unit with no price, offered as the project's other units are, and only where that use or a
 * size is asked for: an unpriced floor must not let a project past a budget its units fail.
 */
function floorOnly(
  configs: ConfigurationRow[],
  floors: FloorGroupRow[],
  query: ProjectQuery,
): ConfigurationRow[] {
  const listed = new Set(configs.map((u) => u.unitKind));
  const offerModes = [...new Set(configs.flatMap((u) => u.offerModes))];
  const budget = query.priceMinInr != null || query.priceMaxInr != null;
  const wanted = (f: FloorGroupRow) =>
    query.unitKinds?.includes(f.unitKind) || (query.areaMinSqft != null && !budget);
  if (!configs.length) return [];
  return floors
    .filter(
      (f) =>
        !listed.has(f.unitKind) && MODE_UNIT_KINDS[query.mode].includes(f.unitKind) && wanted(f),
    )
    .map((f) => ({
      ...configs[0]!,
      unitKind: f.unitKind,
      bedrooms: null,
      carpetAreaSqft: f.unitsPerFloor === 1 ? (floorCarpet(f) ?? 0) : (f.carpetMinSqft ?? 0),
      carpetAreaMaxSqft: f.unitsPerFloor === 1 ? null : f.carpetMaxSqft,
      offerModes,
      priceMinInr: null,
      priceMaxInr: null,
      priceOnRequest: true,
      rentMinInr: null,
      rentMaxInr: null,
    }));
}

/** An amenity's name, from the catalogue or as typed on the project. */
export const amenityNames = (c: Catalog, rows: ProjectAmenityRow[]): string[] =>
  rows.map((a) => (a.amenityId ? c.index.amenity.get(a.amenityId)?.name : a.customLabel) ?? '');

function projectPoints(c: Catalog, p: ProjectRow, query: ProjectQuery): MatchPoint[] {
  const points: MatchPoint[] = [];
  if (query.stages?.length) {
    points.push({ ask: 'stage', stage: p.stage, met: query.stages.includes(p.stage) });
  }
  if (query.blockIds?.length) {
    points.push({
      ask: 'block',
      block: c.index.block.get(p.blockId)!.name,
      met: query.blockIds.includes(p.blockId),
    });
  }
  if (query.developerId) {
    points.push({
      ask: 'developer',
      developer: c.index.developer.get(p.developerId)!.name,
      met: p.developerId === query.developerId,
    });
  }
  // SEZ/DTA only exists in Commercial mode.
  if (query.mode === 'commercial' && query.regZone) {
    points.push({ ask: 'zone', zone: p.regZone, met: p.regZone === query.regZone });
  }
  if (query.possessionBy) {
    points.push({
      ask: 'possession',
      date: p.possessionDate,
      met:
        p.stage === 'ready_to_move' ||
        (p.possessionDate ? p.possessionDate <= query.possessionBy : null),
    });
  }

  const amenities = c.projectAmenities.filter((a) => a.projectId === p.id);
  if (query.amenityIds?.length) {
    const have = new Set(amenities.map((a) => a.amenityId));
    for (const id of query.amenityIds) {
      points.push({
        ask: 'amenity',
        name: c.index.amenity.get(id)?.name ?? id,
        met: have.has(id),
      });
    }
  }
  if (query.features?.length) {
    const have = featuresOf(amenityNames(c, amenities));
    for (const feature of query.features) {
      // A project with no amenities listed has not said it lacks one.
      points.push({ ask: 'feature', feature, met: amenities.length ? have.has(feature) : null });
    }
  }
  if (query.handover) {
    const have = handoversOf(p.facts?.fit_out);
    points.push({
      ask: 'handover',
      wanted: query.handover,
      have,
      met: have.length ? have.includes(query.handover) : null,
    });
  }
  if (query.maxMetroKm != null) {
    const metro = c.nearby
      .filter((n) => n.projectId === p.id && n.category === 'metro')
      .map((n) => n.distanceKm);
    const km = metro.length ? Math.min(...metro) : null;
    points.push({
      ask: 'metro',
      km,
      withinKm: query.maxMetroKm,
      met: km == null ? null : km <= query.maxMetroKm,
    });
  }
  if (query.reraOnly) {
    points.push({ ask: 'rera', met: c.rera.some((r) => r.projectId === p.id) });
  }
  if (query.withPhotos) {
    points.push({
      ask: 'photos',
      met: c.media.some((m) => m.projectId === p.id && m.kind === 'photo'),
    });
  }
  return points;
}

export function assess(c: Catalog, p: ProjectRow, query: ProjectQuery): Assessment {
  const floors = c.floorGroups.filter((f) => f.projectId === p.id);
  const configs = configsOf(c, p.id, query.mode);
  const points = [
    ...bestUnit([...configs, ...floorOnly(configs, floors, query)], query, floors),
    ...projectPoints(c, p, query),
  ];
  return { points, strict: points.every(passes), score: scoreOf(points, query) };
}
