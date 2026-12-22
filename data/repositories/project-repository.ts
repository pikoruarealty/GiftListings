import type {
  FeaturedSlot,
  FilterOptions,
  Id,
  Mode,
  Page,
  ProjectDetail,
  ProjectQuery,
  ProjectSummary,
  ProjectUnlocked,
  PopularSearch,
  SearchSuggestion,
  VerificationToken,
} from '../types';

/**
 * Read access to published projects. Server-side only (see data/index.ts).
 *
 * Contract the real implementation must keep:
 *  - only `published` projects are ever returned;
 *  - mode filtering follows lib/rules/mode (residential: residential|mixed,
 *    commercial: commercial|mixed|retail|hospitality);
 *  - open methods NEVER return gated URLs or exact units available;
 *  - `getUnlocked` requires a valid VerificationToken and returns everything gated.
 */
export interface ProjectRepository {
  list(query: ProjectQuery): Promise<Page<ProjectSummary>>;
  getBySlug(slug: string): Promise<ProjectDetail | null>;
  /** Saved and recently viewed: unknown or unpublished ids are silently skipped. Order follows `ids`. */
  getSummariesByIds(ids: Id[]): Promise<ProjectSummary[]>;
  /** Home banner carousel, already filtered by segment and date window. */
  listFeatured(mode: Mode): Promise<FeaturedSlot[]>;
  /** Stage = new_launch, newest launch first. */
  listNewLaunches(mode: Mode, limit: number): Promise<ProjectSummary[]>;
  /** Same block or developer, same mode. Derived, not stored. */
  listRelated(projectId: Id, limit: number): Promise<ProjectSummary[]>;
  /** Slugs of every published project, for static params and the sitemap. */
  listAllSlugs(): Promise<{ slug: string; updatedAt: string }[]>;
  suggest(text: string, mode: Mode, limit: number): Promise<SearchSuggestion[]>;
  /** What the search bar and filter sheet offer for this mode. */
  listFilterOptions(mode: Mode): Promise<FilterOptions>;
  /** Derived from search activity in the real system; static for the mock. */
  listPopularSearches(mode: Mode): Promise<PopularSearch[]>;
  /** OTP-gated: price sheet, brochure PDF, gated documents, exact unit availability. */
  getUnlocked(projectId: Id, token: VerificationToken): Promise<ProjectUnlocked>;
}
