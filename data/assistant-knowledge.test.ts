import { describe, expect, it } from 'vitest';
import { createDeveloperRepository } from './catalog/developer-repository';
import { createProjectRepository } from './catalog/project-repository';
import { loadMockCatalog } from './mock/catalog';
import { readKnowledge } from './assistant-knowledge';

describe('what the assistant is told', () => {
  it('has a line per project with each unit type’s own price', async () => {
    const knowledge = await readKnowledge(
      createProjectRepository(loadMockCatalog, () => false),
      createDeveloperRepository(loadMockCatalog),
    );
    expect(knowledge.slugs.length).toBe(knowledge.listings.length);
    const line = knowledge.listings.find((l) => l.startsWith('aurelia-skyline-residences |'))!;
    expect(line).toMatch(/3 BHK [\d,]+ sq ft carpet for ₹[\d.]+ Cr/);
    expect(line).toContain('price ₹1.12 Cr');
    // Gated availability never reaches it.
    expect(line).not.toMatch(/available|unit(s)? left/i);
  });
});
