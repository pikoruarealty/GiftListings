// MOCK-DATA: replace with the real block repository.
import type { BlockRepository } from '../repositories/block-repository';
import { blockSlug, projectsInMode, toBlockSummary, toSummary } from './assemble';
import { db } from './db';

export const mockBlockRepository: BlockRepository = {
  async listZones() {
    return db.zones;
  },
  async listBlocks(mode) {
    return db.blocks.map((b) => toBlockSummary(b, mode));
  },
  async getBySlug(slug, mode) {
    const row = db.blocks.find((b) => blockSlug(b) === slug);
    return row ? toBlockSummary(row, mode) : null;
  },
  async listProjects(blockId, mode) {
    return projectsInMode(mode)
      .filter((p) => p.blockId === blockId)
      .map(toSummary);
  },
  async listAllSlugs() {
    return db.blocks.map(blockSlug);
  },
  async listGeneralFaqs() {
    return db.faqs.filter((f) => f.projectId === null).sort((a, b) => a.sort - b.sort);
  },
};
