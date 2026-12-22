// MOCK-DATA: replace with the real developer repository.
import type { DeveloperRepository } from '../repositories/developer-repository';
import { projectsInMode, toSummary } from './assemble';
import { db } from './db';

export const mockDeveloperRepository: DeveloperRepository = {
  async list() {
    return db.developers.map((d) => ({
      ...d,
      publishedProjectCount: db.projects.filter((p) => p.developerId === d.id).length,
    }));
  },
  async getBySlug(slug) {
    return db.developers.find((d) => d.slug === slug) ?? null;
  },
  async listProjects(developerId, mode) {
    const rows = mode ? projectsInMode(mode) : db.projects;
    return rows.filter((p) => p.developerId === developerId).map(toSummary);
  },
  async listAllSlugs() {
    const latest = new Map<string, string>();
    db.projects.forEach((p) => {
      const cur = latest.get(p.developerId) ?? '';
      if (p.updatedAt > cur) latest.set(p.developerId, p.updatedAt);
    });
    return db.developers.map((d) => ({
      slug: d.slug,
      updatedAt: latest.get(d.id) ?? new Date().toISOString(),
    }));
  },
};
