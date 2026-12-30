/** Listing, search and project reads over the catalogue (sample data or database). */
import { isProjectInMode, projectPageMode } from '@/lib/rules/mode';
import { offerModesForMode } from '@/lib/rules/offer-modes';
import { journeyTimes } from '@/lib/geo/travel-times';
import { FEATURES, featuresOf, type Feature } from '@/lib/match/features';
import { MODE_UNIT_KINDS } from '@/lib/search-options';
import { HANDOVERS, handoversOf, type Handover } from '@/lib/match/handover';
import type { ProjectRepository } from '../repositories/project-repository';
import type {
  FeaturedSlot,
  FilterOptions,
  Id,
  Journey,
  Mode,
  Page,
  ProjectQuery,
  ProjectSummary,
  ProjectUnlocked,
  SearchSuggestion,
  VerificationToken,
} from '../types';
import { UnverifiedError } from '../repositories/errors';
import {
  blockSlug,
  configsOf,
  projectsInMode,
  toDetail,
  toDocument,
  toMedia,
  toSummary,
} from './assemble';
import type { Catalog, LoadCatalog } from './catalog';
import { amenityNames, assess, fitRank, type Assessment } from './match';
import type { ProjectRow } from './rows';

const DEFAULT_PAGE_SIZE = 12;

function matchesText(c: Catalog, p: ProjectRow, text: string, mode: Mode): boolean {
  const q = text.trim().toLowerCase();
  if (!q) return true;
  const block = c.index.block.get(p.blockId);
  const dev = c.index.developer.get(p.developerId);
  const labels = configsOf(c, p.id, mode).map((u) => u.label);
  const haystack = [
    p.name,
    p.nameEn,
    dev?.name,
    dev?.nameEn,
    block?.name,
    p.footprint,
    p.addressText,
    ...labels,
  ]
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

interface Candidate {
  row: ProjectRow;
  found: Assessment;
}

/** How many near misses are offered when nothing matches. */
const CLOSEST = 6;

/** The mode's projects that the search text names, each assessed against what was asked. */
function candidates(c: Catalog, query: ProjectQuery): Candidate[] {
  return projectsInMode(c, query.mode)
    .filter((p) => !query.text || matchesText(c, p, query.text, query.mode))
    .map((row) => ({ row, found: assess(c, row, query) }));
}

/** 0 when a budget was asked for and the price is known, 1 when it is on request. */
const unpriced = (a: Candidate) =>
  Number(a.found.points.some((p) => p.ask === 'budget' && p.met === null));
const metroOf = (a: Candidate) =>
  a.found.points.find((p) => p.ask === 'metro')?.km ?? Number.MAX_SAFE_INTEGER;

function sortProjects(c: Catalog, rows: Candidate[], query: ProjectQuery): Candidate[] {
  const sort = query.sort ?? 'relevance';
  const price = new Map(
    rows.map(({ row }) => [
      row.id,
      priceRange(toSummary(c, row, query.mode), query.offerMode)?.[0] ?? null,
    ]),
  );
  return [...rows].sort((a, b) => {
    switch (sort) {
      case 'newest':
        return (b.row.launchDate ?? '').localeCompare(a.row.launchDate ?? '');
      case 'possession':
        return (a.row.possessionDate ?? '9999').localeCompare(b.row.possessionDate ?? '9999');
      case 'price_asc':
        return (
          (price.get(a.row.id) ?? Number.MAX_SAFE_INTEGER) -
          (price.get(b.row.id) ?? Number.MAX_SAFE_INTEGER)
        );
      case 'price_desc':
        return (price.get(b.row.id) ?? -1) - (price.get(a.row.id) ?? -1);
      default:
        // A space that fits before floors or units that add up, then known prices before "on
        // request", then nearer the metro if that was asked.
        return (
          fitRank(a.found.points) - fitRank(b.found.points) ||
          unpriced(a) - unpriced(b) ||
          metroOf(a) - metroOf(b) ||
          b.row.updatedAt.localeCompare(a.row.updatedAt)
        );
    }
  });
}

/** Travel to the commute place for every project on the map; null when it cannot be had. */
async function journeysTo(
  rows: ProjectRow[],
  commute: NonNullable<ProjectQuery['commute']>,
  travel: typeof journeyTimes,
): Promise<Map<Id, Journey> | null> {
  const placed = rows.filter((p) => p.lat != null && p.lng != null);
  const answers = await travel(
    placed.map((p) => ({ lat: p.lat!, lng: p.lng! })),
    commute.to,
    commute.travelMode,
  );
  return (
    answers && new Map(placed.flatMap((p, i) => (answers[i] ? [[p.id, answers[i]!] as const] : [])))
  );
}

function isLive(slot: { startsOn: string | null; endsOn: string | null }, today: string): boolean {
  return (!slot.startsOn || slot.startsOn <= today) && (!slot.endsOn || slot.endsOn >= today);
}

export function createProjectRepository(
  load: LoadCatalog,
  isValidToken: (token: VerificationToken) => boolean,
  travel: typeof journeyTimes = journeyTimes,
): ProjectRepository {
  return {
    async list(query) {
      const c = await load();
      const named = candidates(c, query);
      // Words that name nothing are set aside, so there is still something close to show.
      const textUnmatched = !!query.text && !named.length;
      const all = textUnmatched ? candidates(c, { ...query, text: undefined }) : named;
      let rows = textUnmatched ? [] : all.filter((a) => a.found.strict);

      const { commute } = query;
      const journeys = commute
        ? await journeysTo(
            all.map((a) => a.row),
            commute,
            travel,
          )
        : null;
      const max = commute?.maxMinutes;
      const within = (a: Candidate) =>
        !journeys || max == null || (journeys.get(a.row.id)?.minutes ?? Infinity) <= max;
      rows = rows.filter(within);
      // Nothing matches: the closest are shown, however far off (user, 2026-12-30). Never none.
      let near: Candidate[] = [];
      if (!rows.length) near = all.some(within) ? all.filter(within) : all;

      const summary = ({ row, found }: Candidate): ProjectSummary => ({
        ...toSummary(c, row, query.mode),
        ...(journeys ? { journey: journeys.get(row.id) ?? null } : {}),
        ...(found.points.length ? { match: found.points } : {}),
      });
      const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
      // A page past the last one shows the last.
      const pages = Math.max(1, Math.ceil(rows.length / pageSize));
      const page = Math.min(pages, Math.max(1, query.page ?? 1));
      const items = sortProjects(c, rows, query)
        .slice((page - 1) * pageSize, page * pageSize)
        .map(summary);
      const result: Page<ProjectSummary> = { items, total: rows.length, page, pageSize };
      if (!rows.length && near.length) {
        result.closest = [...near]
          .sort((a, b) => b.found.score - a.found.score || metroOf(a) - metroOf(b))
          .slice(0, CLOSEST)
          .map(summary);
      }
      if (textUnmatched) result.textUnmatched = true;
      return commute && !journeys ? { ...result, journeysUnavailable: true } : result;
    },

    async getBySlug(slug) {
      const c = await load();
      const row = c.projects.find((p) => p.slug === slug);
      return row ? toDetail(c, row) : null;
    },

    async getSummariesByIds(ids) {
      const c = await load();
      return ids
        .map((id) => c.index.project.get(id))
        .filter((p): p is ProjectRow => !!p)
        .map((p) => toSummary(c, p));
    },

    async listFeatured(mode) {
      const c = await load();
      const today = new Date().toISOString().slice(0, 10);
      return c.featured
        .filter((s) => (s.segment === 'both' || s.segment === mode) && isLive(s, today))
        .sort((a, b) => a.sort - b.sort)
        .map((s) => ({ s, p: c.index.project.get(s.projectId) }))
        .filter(
          (x): x is { s: (typeof c.featured)[number]; p: ProjectRow } =>
            !!x.p && isProjectInMode(x.p.projectType, mode),
        )
        .map<FeaturedSlot>(({ s, p }) => ({
          id: s.id,
          segment: s.segment,
          sort: s.sort,
          startsOn: s.startsOn,
          endsOn: s.endsOn,
          project: toSummary(c, p, mode),
        }));
    },

    async listNewLaunches(mode, limit) {
      const c = await load();
      return projectsInMode(c, mode)
        .filter((p) => p.stage === 'new_launch')
        .sort((a, b) => (b.launchDate ?? '').localeCompare(a.launchDate ?? ''))
        .slice(0, limit)
        .map((p) => toSummary(c, p, mode));
    },

    async listRelated(projectId, limit) {
      const c = await load();
      const self = c.index.project.get(projectId);
      if (!self) return [];
      const mode = projectPageMode(self.projectType);
      const others = projectsInMode(c, mode).filter((p) => p.id !== projectId);
      const score = (p: ProjectRow) =>
        (p.developerId === self.developerId ? 2 : 0) +
        (p.blockId === self.blockId ? 2 : 0) +
        (p.projectType === self.projectType ? 1 : 0);
      return others
        .sort((a, b) => score(b) - score(a))
        .slice(0, limit)
        .map((p) => toSummary(c, p, mode));
    },

    async listAllSlugs() {
      const c = await load();
      return c.projects.map((p) => ({ slug: p.slug, updatedAt: p.updatedAt }));
    },

    async suggest(text, mode, limit): Promise<SearchSuggestion[]> {
      const c = await load();
      const q = text.trim().toLowerCase();
      if (!q) return [];
      const projects = projectsInMode(c, mode)
        .filter((p) => matchesText(c, p, q, mode))
        .map<SearchSuggestion>((p) => ({
          kind: 'project',
          label: p.name,
          sublabel: c.index.block.get(p.blockId)?.name ?? null,
          href: `/projects/${p.slug}`,
        }));
      const developers = c.developers
        .filter((d) => [d.name, d.nameEn].some((name) => name?.toLowerCase().includes(q)))
        .map<SearchSuggestion>((d) => ({
          kind: 'developer',
          label: d.name,
          sublabel: 'Developer',
          href: `/developers/${d.slug}`,
        }));
      return [...projects, ...developers].slice(0, limit);
    },

    async listFilterOptions(mode): Promise<FilterOptions> {
      const c = await load();
      const rows = projectsInMode(c, mode);
      const configs = rows.flatMap((p) => configsOf(c, p.id, mode));
      const has = <T, U extends T>(values: T[], all: readonly U[]) =>
        all.filter((v) => values.includes(v));
      const ids = new Set(rows.map((p) => p.id));
      const amenityIds = new Set(
        c.projectAmenities.filter((a) => ids.has(a.projectId)).map((a) => a.amenityId),
      );
      const byName = <T extends { name: string }>(a: T, b: T) =>
        a.name.localeCompare(b.name, 'en', { numeric: true });
      const features = featuresOf(
        amenityNames(
          c,
          c.projectAmenities.filter((a) => ids.has(a.projectId)),
        ),
      );
      const handovers = new Set(rows.flatMap((p) => handoversOf(p.facts?.fit_out)));
      return {
        handovers: (Object.keys(HANDOVERS) as Handover[]).filter((h) => handovers.has(h)),
        features: (Object.keys(FEATURES) as Feature[]).filter((f) => features.has(f)),
        amenities: c.amenities
          .filter((a) => amenityIds.has(a.id))
          .map((a) => ({ id: a.id, name: a.name }))
          .sort(byName),
        blocks: c.blocks
          .filter((b) => rows.some((p) => p.blockId === b.id))
          .map((b) => ({ slug: blockSlug(c, b), name: b.name }))
          .sort(byName),
        developers: c.developers
          .filter((d) => rows.some((p) => p.developerId === d.id))
          .map((d) => ({ slug: d.slug, name: d.name }))
          .sort(byName),
        possessionYears: [
          ...new Set(
            rows.flatMap((p) => (p.possessionDate ? [Number(p.possessionDate.slice(0, 4))] : [])),
          ),
        ].sort(),
        offerModes: has(
          configs.flatMap((u) => u.offerModes),
          offerModesForMode(mode),
        ),
        stages: has(
          rows.map((p) => p.stage),
          ['upcoming', 'new_launch', 'under_construction', 'ready_to_move'] as const,
        ),
        bedrooms: [
          ...new Set(configs.flatMap((u) => (u.bedrooms == null ? [] : [u.bedrooms]))),
        ].sort((a, b) => a - b),
        unitKinds: has(
          configs.map((u) => u.unitKind),
          MODE_UNIT_KINDS[mode],
        ),
        zones:
          mode === 'commercial'
            ? has(
                rows.map((p) => p.regZone),
                ['sez', 'dta'] as const,
              )
            : [],
        hasSalePrices: configs.some((u) => u.offerModes.includes('buy') && !u.priceOnRequest),
        hasMonthlyPrices: configs.some(
          (u) => u.rentMinInr != null && u.offerModes.some((o) => o !== 'buy'),
        ),
      };
    },

    async listPopularSearches(mode) {
      const c = await load();
      return c.popularSearches[mode];
    },

    async getUnlocked(projectId: Id, token: VerificationToken): Promise<ProjectUnlocked> {
      if (!isValidToken(token)) throw new UnverifiedError();
      const c = await load();
      const seed = c.unlocked.projects[projectId];
      const media = c.media.filter((m) => m.projectId === projectId);
      const documents = c.documents.filter((d) => d.projectId === projectId);
      const priceSheet = media.find((m) => m.kind === 'price_sheet');
      const brochure = media.find((m) => m.kind === 'brochure');
      return {
        projectId,
        priceSheetUrl: priceSheet?.url ?? null,
        brochureUrl: brochure?.url ?? null,
        configurationAvailability: configsOf(c, projectId).map((u) => ({
          configurationId: u.id,
          unitsTotal: u.unitsTotal,
          unitsAvailable: seed?.configurationAvailability[u.id] ?? 0,
        })),
        towerAvailability: c.towers
          .filter((t) => t.projectId === projectId)
          .map((t) => ({ towerId: t.id, unitsAvailable: seed?.towerAvailability[t.id] ?? 0 })),
        media: media.map((m) => toMedia(m, true)),
        documents: documents.map((d) => toDocument(d, true)),
      };
    },
  };
}
