import type { Developer, DeveloperSummary, Mode, ProjectSummary } from '../types';

export interface DeveloperRepository {
  list(): Promise<DeveloperSummary[]>;
  getBySlug(slug: string): Promise<Developer | null>;
  listProjects(developerId: string, mode?: Mode): Promise<ProjectSummary[]>;
  listAllSlugs(): Promise<{ slug: string; updatedAt: string }[]>;
}
