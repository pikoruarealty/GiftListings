import type { BlockRepository } from '../repositories/block-repository';
import { blockSlug, projectsInMode, toBlockSummary, toSummary } from './assemble';
import type { LoadCatalog } from './catalog';

export function createBlockRepository(load: LoadCatalog): BlockRepository {
  return {
    async listZones() {
      return (await load()).zones;
    },
    async listBlocks(mode) {
      const c = await load();
      return c.blocks.map((b) => toBlockSummary(c, b, mode));
    },
    async getBySlug(slug, mode) {
      const c = await load();
      const row = c.blocks.find((b) => blockSlug(c, b) === slug);
      return row ? toBlockSummary(c, row, mode) : null;
    },
    async listProjects(blockId, mode) {
      const c = await load();
      return projectsInMode(c, mode)
        .filter((p) => p.blockId === blockId)
        .map((p) => toSummary(c, p, mode));
    },
    async listAllSlugs() {
      const c = await load();
      return c.blocks.map((b) => blockSlug(c, b));
    },
    async listGeneralFaqs() {
      const c = await load();
      return c.faqs.filter((f) => f.projectId === null).sort((a, b) => a.sort - b.sort);
    },
  };
}
