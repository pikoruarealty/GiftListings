'use server';

import { headers } from 'next/headers';
import {
  getBlockRepository,
  getCommuteService,
  getDeveloperRepository,
  getProjectRepository,
} from '@/data';
import { pageLink, privateName } from '@/lib/files';
import { pageSizes } from '@/lib/page-images';
import { parseListingsParams, toProjectQuery } from '@/lib/listings-params';
import { callerKey, createRateLimiter } from '@/lib/security/rate-limit';
import { sessionSecret } from '@/lib/session';
import type {
  Id,
  PlaceSuggestion,
  ProjectSummary,
  SearchSuggestion,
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

/** A generous limit for one person typing; the place search itself is a shared server. */
const placeSearches = createRateLimiter(40, 60_000);

export async function searchPlacesAction(text: string): Promise<PlaceSuggestion[] | null> {
  const query = String(text).trim().slice(0, 80);
  if (query.length < 3) return [];
  const caller = callerKey(await headers());
  if (caller && !placeSearches.allow(caller)) return null;
  return getCommuteService().search(query);
}
