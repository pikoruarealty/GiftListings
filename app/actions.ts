'use server';

import { headers } from 'next/headers';
import {
  getBlockRepository,
  getCommuteService,
  getDeveloperRepository,
  getProjectRepository,
} from '@/data';
import { fileLink } from '@/lib/files';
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

export interface UnlockedFile {
  kind: 'price' | 'brochure' | 'document';
  /** Tells documents apart; price sheet and brochure use their kind. */
  id: string;
  name: string;
  url: string;
}

/** The gated files for a verified number. The repository checks the token. */
export async function unlockedFilesAction(
  projectId: Id,
  token: VerificationToken,
): Promise<UnlockedFile[]> {
  const unlocked = await getProjectRepository().getUnlocked(projectId, token);
  const link = (url: string) => fileLink(url, sessionSecret());
  const files: UnlockedFile[] = [];
  if (unlocked.priceSheetUrl) {
    files.push({
      kind: 'price',
      id: 'price',
      name: 'Price sheet',
      url: link(unlocked.priceSheetUrl),
    });
  }
  if (unlocked.brochureUrl) {
    files.push({
      kind: 'brochure',
      id: 'brochure',
      name: 'Brochure',
      url: link(unlocked.brochureUrl),
    });
  }
  for (const doc of unlocked.documents) {
    if (doc.accessTier === 'otp' && doc.url) {
      files.push({ kind: 'document', id: doc.id, name: doc.name, url: link(doc.url) });
    }
  }
  return files;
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
