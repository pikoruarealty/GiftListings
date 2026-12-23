// MOCK-DATA: replace with the real project repository.
import { isProjectInMode } from '@/lib/rules/mode';
import { offerModesForMode } from '@/lib/rules/offer-modes';
import { MODE_UNIT_KINDS } from '@/lib/search-options';
import type { ProjectRepository } from '../repositories/project-repository';
import type {
  FeaturedSlot,
  FilterOptions,
  Id,
  Mode,
  Page,
  ProjectQuery,
  ProjectSummary,
  ProjectUnlocked,
  SearchSuggestion,
  VerificationToken,
} from '../types';
import {
  blockSlug,
  configsOf,
  projectsInMode,
  toDetail,
  toDocument,
  toMedia,
  toSummary,
} from './assemble';
import { estimateMinutes } from './commute-service';
import { db, index } from './db';
import type { ProjectRow } from './seed-types';
import { isValidMockToken, UnverifiedError } from './token';

const DEFAULT_PAGE_SIZE = 12;

function matchesText(p: ProjectRow, text: string): boolean {
  const q = text.trim().toLowerCase();
  if (!q) return true;
  const block = index.block.get(p.blockId);
  const dev = index.developer.get(p.developerId);
  const labels = configsOf(p.id).map((c) => c.label);
  const haystack = [p.name, dev?.name, block?.name, p.footprint, p.addressText, ...labels]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return q.split(/\s+/).every((word) => haystack.includes(word));
}

/** What a budget is compared with: monthly amounts when renting or leasing, else sale price. */
function priceRange(s: ProjectSummary, offer: ProjectQuery['offerMode']): [number, number] | null {
  if (offer === 'rent' || offer === 'lease') {
    const range = s.monthly[offer];
    return range ? [range.minInr, range.maxInr] : null;
  }
  return s.priceMinInr == null || s.priceMaxInr == null ? null : [s.priceMinInr, s.priceMaxInr];
}

function sortProjects(rows: ProjectRow[], query: ProjectQuery): ProjectRow[] {
  const sort = query.sort ?? 'relevance';
  const summaries = new Map(rows.map((r) => [r.id, toSummary(r)]));
  const price = (r: ProjectRow) => priceRange(summaries.get(r.id)!, query.offerMode)?.[0] ?? null;
  const out = [...rows];
  out.sort((a, b) => {
    switch (sort) {
      case 'newest':
        return (b.launchDate ?? '').localeCompare(a.launchDate ?? '');
      case 'possession':
        return (a.possessionDate ?? '9999').localeCompare(b.possessionDate ?? '9999');
      case 'price_asc':
        return (price(a) ?? Number.MAX_SAFE_INTEGER) - (price(b) ?? Number.MAX_SAFE_INTEGER);
      case 'price_desc':
        return (price(b) ?? -1) - (price(a) ?? -1);
      default:
        return b.updatedAt.localeCompare(a.updatedAt);
    }
  });
  return out;
}

function filterProjects(query: ProjectQuery): ProjectRow[] {
  return projectsInMode(query.mode).filter((p) => {
    const configs = configsOf(p.id);
    if (query.offerMode && !configs.some((c) => c.offerModes.includes(query.offerMode!)))
      return false;
    if (query.text && !matchesText(p, query.text)) return false;
    if (query.blockIds?.length && !query.blockIds.includes(p.blockId)) return false;
    if (query.developerId && p.developerId !== query.developerId) return false;
    if (query.stages?.length && !query.stages.includes(p.stage)) return false;
    if (
      query.bedrooms?.length &&
      !configs.some((c) => c.bedrooms != null && query.bedrooms!.includes(c.bedrooms))
    )
      return false;
    if (query.unitKinds?.length && !configs.some((c) => query.unitKinds!.includes(c.unitKind)))
      return false;
    // SEZ/DTA filter only exists in Commercial mode.
    if (query.mode === 'commercial' && query.regZone && p.regZone !== query.regZone) return false;
    if (
      (query.areaMinSqft != null || query.areaMaxSqft != null) &&
      !configs.some(
        (c) =>
          c.carpetAreaSqft >= (query.areaMinSqft ?? 0) &&
          c.carpetAreaSqft <= (query.areaMaxSqft ?? Number.MAX_SAFE_INTEGER),
      )
    )
      return false;
    if (
      query.possessionBy &&
      p.stage !== 'ready_to_move' &&
      (!p.possessionDate || p.possessionDate > query.possessionBy)
    )
      return false;
    if (query.amenityIds?.length) {
      const have = new Set(
        db.projectAmenities.filter((a) => a.projectId === p.id).map((a) => a.amenityId),
      );
      if (!query.amenityIds.every((id) => have.has(id))) return false;
    }
    if (query.reraOnly && !db.rera.some((r) => r.projectId === p.id)) return false;
    if (query.withPhotos && !db.media.some((m) => m.projectId === p.id && m.kind === 'photo'))
      return false;
    if (
      query.maxMetroKm != null &&
      !db.nearby.some(
        (n) => n.projectId === p.id && n.category === 'metro' && n.distanceKm <= query.maxMetroKm!,
      )
    )
      return false;
    if (query.commute?.maxMinutes != null) {
      const minutes = estimateMinutes(p, query.commute);
      if (minutes == null || minutes > query.commute.maxMinutes) return false;
    }
    if (query.priceMinInr != null || query.priceMaxInr != null) {
      const range = priceRange(toSummary(p), query.offerMode);
      if (!range) return false;
      if (query.priceMinInr != null && range[1] < query.priceMinInr) return false;
      if (query.priceMaxInr != null && range[0] > query.priceMaxInr) return false;
    }
    return true;
  });
}

function isLive(slot: { startsOn: string | null; endsOn: string | null }, today: string): boolean {
  return (!slot.startsOn || slot.startsOn <= today) && (!slot.endsOn || slot.endsOn >= today);
}

export const mockProjectRepository: ProjectRepository = {
  async list(query) {
    const rows = sortProjects(filterProjects(query), query);
    const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
    const page = Math.max(1, query.page ?? 1);
    const commute = query.commute;
    const items = rows
      .slice((page - 1) * pageSize, page * pageSize)
      .map((row) =>
        commute
          ? { ...toSummary(row), commuteMinutes: estimateMinutes(row, commute) }
          : toSummary(row),
      );
    const result: Page<ProjectSummary> = { items, total: rows.length, page, pageSize };
    return result;
  },

  async getBySlug(slug) {
    const row = db.projects.find((p) => p.slug === slug);
    return row ? toDetail(row) : null;
  },

  async getSummariesByIds(ids) {
    return ids
      .map((id) => index.project.get(id))
      .filter((p): p is ProjectRow => !!p)
      .map(toSummary);
  },

  async listFeatured(mode) {
    const today = new Date().toISOString().slice(0, 10);
    return db.featured
      .filter((s) => (s.segment === 'both' || s.segment === mode) && isLive(s, today))
      .sort((a, b) => a.sort - b.sort)
      .map((s) => ({ s, p: index.project.get(s.projectId) }))
      .filter(
        (x): x is { s: (typeof db.featured)[number]; p: ProjectRow } =>
          !!x.p && isProjectInMode(x.p.projectType, mode),
      )
      .map<FeaturedSlot>(({ s, p }) => ({
        id: s.id,
        segment: s.segment,
        sort: s.sort,
        startsOn: s.startsOn,
        endsOn: s.endsOn,
        project: toSummary(p),
      }));
  },

  async listNewLaunches(mode, limit) {
    return projectsInMode(mode)
      .filter((p) => p.stage === 'new_launch')
      .sort((a, b) => (b.launchDate ?? '').localeCompare(a.launchDate ?? ''))
      .slice(0, limit)
      .map(toSummary);
  },

  async listRelated(projectId, limit) {
    const self = index.project.get(projectId);
    if (!self) return [];
    const others = db.projects.filter((p) => p.id !== projectId);
    const score = (p: ProjectRow) =>
      (p.developerId === self.developerId ? 2 : 0) +
      (p.blockId === self.blockId ? 2 : 0) +
      (p.projectType === self.projectType ? 1 : 0);
    return others
      .sort((a, b) => score(b) - score(a))
      .slice(0, limit)
      .map(toSummary);
  },

  async listAllSlugs() {
    return db.projects.map((p) => ({ slug: p.slug, updatedAt: p.updatedAt }));
  },

  async suggest(text, mode, limit): Promise<SearchSuggestion[]> {
    const q = text.trim().toLowerCase();
    if (!q) return [];
    const projects = projectsInMode(mode)
      .filter((p) => matchesText(p, q))
      .map<SearchSuggestion>((p) => ({
        kind: 'project',
        label: p.name,
        sublabel: index.block.get(p.blockId)?.name ?? null,
        href: `/projects/${p.slug}`,
      }));
    const developers = db.developers
      .filter((d) => d.name.toLowerCase().includes(q))
      .map<SearchSuggestion>((d) => ({
        kind: 'developer',
        label: d.name,
        sublabel: 'Developer',
        href: `/developers/${d.slug}`,
      }));
    return [...projects, ...developers].slice(0, limit);
  },

  async listFilterOptions(mode): Promise<FilterOptions> {
    const rows = projectsInMode(mode);
    const configs = rows.flatMap((p) => configsOf(p.id));
    const has = <T, U extends T>(values: T[], all: readonly U[]) =>
      all.filter((v) => values.includes(v));
    const ids = new Set(rows.map((p) => p.id));
    const amenityIds = new Set(
      db.projectAmenities.filter((a) => ids.has(a.projectId)).map((a) => a.amenityId),
    );
    const byName = <T extends { name: string }>(a: T, b: T) =>
      a.name.localeCompare(b.name, 'en', { numeric: true });
    return {
      amenities: db.amenities
        .filter((a) => amenityIds.has(a.id))
        .map((a) => ({ id: a.id, name: a.name }))
        .sort(byName),
      blocks: db.blocks
        .filter((b) => rows.some((p) => p.blockId === b.id))
        .map((b) => ({ slug: blockSlug(b), name: b.name }))
        .sort(byName),
      developers: db.developers
        .filter((d) => rows.some((p) => p.developerId === d.id))
        .map((d) => ({ slug: d.slug, name: d.name }))
        .sort(byName),
      possessionYears: [
        ...new Set(
          rows.flatMap((p) => (p.possessionDate ? [Number(p.possessionDate.slice(0, 4))] : [])),
        ),
      ].sort(),
      offerModes: has(
        configs.flatMap((c) => c.offerModes),
        offerModesForMode(mode),
      ),
      stages: has(
        rows.map((p) => p.stage),
        ['upcoming', 'new_launch', 'under_construction', 'ready_to_move'] as const,
      ),
      bedrooms: [...new Set(configs.flatMap((c) => (c.bedrooms == null ? [] : [c.bedrooms])))].sort(
        (a, b) => a - b,
      ),
      unitKinds: has(
        configs.map((c) => c.unitKind),
        MODE_UNIT_KINDS[mode],
      ),
      zones:
        mode === 'commercial'
          ? has(
              rows.map((p) => p.regZone),
              ['sez', 'dta'] as const,
            )
          : [],
      hasSalePrices: configs.some((c) => c.offerModes.includes('buy') && !c.priceOnRequest),
      hasMonthlyPrices: configs.some(
        (c) => c.rentMinInr != null && c.offerModes.some((o) => o !== 'buy'),
      ),
    };
  },

  async listPopularSearches(mode) {
    return db.popularSearches[mode];
  },

  async getUnlocked(projectId: Id, token: VerificationToken): Promise<ProjectUnlocked> {
    if (!isValidMockToken(token)) throw new UnverifiedError();
    const seed = db.unlocked.projects[projectId];
    const media = db.media.filter((m) => m.projectId === projectId);
    const documents = db.documents.filter((d) => d.projectId === projectId);
    const priceSheet = media.find((m) => m.kind === 'price_sheet');
    const brochure = media.find((m) => m.kind === 'brochure');
    return {
      projectId,
      priceSheetUrl: priceSheet?.url ?? null,
      brochureUrl: brochure?.url ?? null,
      configurationAvailability: configsOf(projectId).map((c) => ({
        configurationId: c.id,
        unitsTotal: c.unitsTotal,
        unitsAvailable: seed?.configurationAvailability[c.id] ?? 0,
      })),
      towerAvailability: db.towers
        .filter((t) => t.projectId === projectId)
        .map((t) => ({ towerId: t.id, unitsAvailable: seed?.towerAvailability[t.id] ?? 0 })),
      media: media.map((m) => toMedia(m, true)),
      documents: documents.map((d) => toDocument(d, true)),
    };
  },
};

export type { Mode };
