import type { BlockSummary, Faq, Mode, ProjectSummary, Zone } from '../types';

export interface BlockRepository {
  listZones(): Promise<Zone[]>;
  /** Blocks with derived project counts for the mode (residential or commercial tab). */
  listBlocks(mode: Mode): Promise<BlockSummary[]>;
  getBySlug(slug: string, mode: Mode): Promise<BlockSummary | null>;
  listProjects(blockId: string, mode: Mode): Promise<ProjectSummary[]>;
  listAllSlugs(): Promise<string[]>;
  /** General GIFT City FAQs (faq.projectId = null). */
  listGeneralFaqs(): Promise<Faq[]>;
}
