import { describe, expect, it } from 'vitest';
import { loadMockCatalog } from '../mock/catalog';
import type { ProjectQuery } from '../types';
import { createProjectRepository } from './project-repository';

/** A search that nothing meets still has to show buildings. */
describe('when nothing matches', () => {
  const list = (query: Partial<ProjectQuery>) =>
    createProjectRepository(loadMockCatalog, () => false).list({ mode: 'commercial', ...query });

  it.each([
    ['a size nothing comes near', { areaMinSqft: 9_000_000 }],
    ['one thing nothing has', { developerId: 'nobody' }],
    ['words that name nothing', { text: 'qqqqzz' }],
  ])('shows the closest for %s', async (_, query) => {
    const found = await list(query);
    expect(found.total).toBe(0);
    expect(found.closest?.length).toBeGreaterThan(0);
  });

  it('says when the words were set aside', async () => {
    expect((await list({ text: 'qqqqzz' })).textUnmatched).toBe(true);
  });
});
