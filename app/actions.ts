'use server';

import { getBlockRepository, getDeveloperRepository, getProjectRepository } from '@/data';
import { parseListingsParams, toProjectQuery } from '@/lib/listings-params';
import type { Id, ProjectSummary, SearchSuggestion } from '@/data/types';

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
