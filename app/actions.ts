'use server';

import { headers } from 'next/headers';
import {
  getBlockRepository,
  getCommuteService,
  getDeveloperRepository,
  getInventoryRepository,
  getProjectRepository,
} from '@/data';
import { alertChannels, type AlertChannels } from '@/lib/alerts/config';
import { pageLink, privateName } from '@/lib/files';
import { pageSizes } from '@/lib/page-images';
import { createSearchReader, searchModelOn } from '@/lib/ai/search-reading';
import { understand } from '@/lib/match/understand';
import type { Vocabulary } from '@/lib/match/parse';
import { parseListingsParams, toProjectQuery } from '@/lib/listings-params';
import { callerKey, createRateLimiter } from '@/lib/security/rate-limit';
import { sessionSecret } from '@/lib/session';
import type {
  FilterOptions,
  Id,
  Mode,
  PlaceSuggestion,
  ProjectSummary,
  SearchSuggestion,
  UnitList,
  VerificationToken,
} from '@/data/types';

/**
 * Thin server actions so client components can read through the repositories without
 * importing server code. These pass through; the data layer decides what is returned.
 */
export async function suggestAction(text: string): Promise<SearchSuggestion[]> {
  const repo = getProjectRepository();
  const [res, com] = await Promise.all([
    repo.suggest(text, 'residential', 6),
    repo.suggest(text, 'commercial', 6),
  ]);
  const seen = new Set<string>();
  return [...res, ...com].filter((s) => (seen.has(s.href) ? false : seen.add(s.href))).slice(0, 8);
}

export async function summariesByIdsAction(ids: Id[]): Promise<ProjectSummary[]> {
  return getProjectRepository().getSummariesByIds(ids.slice(0, 50));
}

/** How many projects a /listings query string would show, for the filter panel button. */
export async function countListingsAction(query: string): Promise<number> {
  const p = parseListingsParams(Object.fromEntries(new URLSearchParams(query)));
  const [blocks, developer] = await Promise.all([
    Promise.all(p.blockSlugs.map((slug) => getBlockRepository().getBySlug(slug, p.mode))),
    p.developerSlug ? getDeveloperRepository().getBySlug(p.developerSlug) : null,
  ]);
  const { total } = await getProjectRepository().list({
    ...toProjectQuery(p, {
      blockIds: blocks.flatMap((b) => (b ? [b.id] : [])),
      developerId: developer?.id,
    }),
    page: 1,
    pageSize: 1,
  });
  return total;
}

export interface ViewableFile {
  name: string;
  /** A picture of each page, in order. */
  pages: { url: string; width: number; height: number }[];
}

/**
 * A gated file for a verified number, as pictures of its pages: the file is never sent. `file` is
 * "brochure", "price" or a document's id. The repository checks the token.
 */
export async function viewFileAction(
  projectId: Id,
  file: string,
  token: VerificationToken,
): Promise<ViewableFile | null> {
  const unlocked = await getProjectRepository().getUnlocked(projectId, token);
  const document = unlocked.documents.find((d) => d.id === file && d.accessTier === 'otp');
  const [name, url] =
    file === 'brochure'
      ? ['Brochure', unlocked.brochureUrl]
      : file === 'price'
        ? ['Price sheet', unlocked.priceSheetUrl]
        : [document?.name ?? '', document?.url ?? null];
  if (!url) return null;

  const stored = privateName(url);
  // A public placeholder has nothing to protect: it is its own one page.
  if (!stored) return { name, pages: [{ url, width: 595, height: 842 }] };
  const sizes = await pageSizes(stored);
  if (!sizes) return null;
  const secret = sessionSecret();
  return {
    name,
    pages: sizes.map((size, i) => ({ ...size, url: pageLink(stored, i + 1, secret) })),
  };
}

/** A project's units one by one, for a verified number. The repository checks the token. */
export async function viewUnitsAction(
  projectId: Id,
  token: VerificationToken,
): Promise<UnitList | null> {
  return getInventoryRepository().listUnits(projectId, token);
}

/** A generous limit for one person typing; the place search itself is a shared server. */
const placeSearches = createRateLimiter(40, 60_000);

export async function searchPlacesAction(text: string): Promise<PlaceSuggestion[] | null> {
  const query = String(text).trim().slice(0, 80);
  if (query.length < 3) return [];
  const caller = callerKey(await headers());
  if (caller && !placeSearches.allow(caller)) return null;
  return getCommuteService().search(query);
}

const MODES: Mode[] = ['residential', 'commercial'];
/** The model is paid, so one visitor cannot keep asking it. */
const modelQuestions = createRateLimiter(8, 60_000);
const readWithModel = createSearchReader();

/** The /listings address for a typed search; `picked` is what the search bar already has chosen. */
export async function understandAction(sentence: string, picked = ''): Promise<string> {
  // Names as typed in English and, where translated, in the page's language.
  const repos = [getProjectRepository({ english: true }), getProjectRepository()];
  const [sides, developers] = await Promise.all([
    Promise.all(
      MODES.map(async (mode) => {
        const [options, ...listed] = await Promise.all([
          repos[0]!.listFilterOptions(mode),
          ...repos.map((repo) => repo.list({ mode, pageSize: 500 })),
        ]);
        return { mode, options, projects: listed.flatMap((page) => page.items) };
      }),
    ),
    getDeveloperRepository({ english: true }).list(),
  ]);
  const vocabulary: Vocabulary = {
    blocks: sides
      .flatMap((s) => s.options.blocks)
      .map((b) => ({ slug: b.slug, blockNo: Number(/Block (\d+)/.exec(b.name)?.[1]) })),
    developers: developers.map((d) => ({ slug: d.slug, name: d.name })),
    projects: [...new Set(sides.flatMap((s) => s.projects.map((p) => p.name)))],
  };

  const namedIn = async (words: string) => {
    const wanted = words.toLowerCase().split(' ');
    const holds = (name: string) => wanted.every((w) => name.toLowerCase().includes(w));
    return sides
      .filter((s) => s.projects.some((p) => holds(p.name) || holds(p.developer.name)))
      .map((s) => s.mode);
  };

  const model = searchModelOn()
    ? async (text: string) => {
        const caller = callerKey(await headers());
        if (caller && !modelQuestions.allow(caller)) return null;
        return readWithModel(text, vocabulary);
      }
    : undefined;

  return understand(String(sentence), String(picked), { vocabulary, namedIn, model });
}

/** What the requirement popup can offer on one side: only what some project has. */
/** What the three questions can ask about, and the ways an alert for the answers can be sent. */
export async function finderOptionsAction(
  mode: Mode,
): Promise<{ options: FilterOptions; channels: AlertChannels }> {
  return {
    options: await getProjectRepository().listFilterOptions(mode),
    channels: alertChannels(),
  };
}
