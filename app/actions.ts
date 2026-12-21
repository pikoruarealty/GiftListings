'use server';

import { getProjectRepository } from '@/data';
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
