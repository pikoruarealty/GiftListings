import type { DeveloperRepository } from '../repositories/developer-repository';
import { projectsInMode, toSummary } from './assemble';
import type { LoadCatalog } from './catalog';

export function createDeveloperRepository(load: LoadCatalog): DeveloperRepository {
  return {
    async list() {
      const c = await load();
      return c.developers.map((d) => ({
        ...d,
        publishedProjectCount: c.projects.filter((p) => p.developerId === d.id).length,
      }));
    },
    async getBySlug(slug) {
      return (await load()).developers.find((d) => d.slug === slug) ?? null;
    },
    async listProjects(developerId, mode) {
      const c = await load();
      const rows = mode ? projectsInMode(c, mode) : c.projects;
      return rows.filter((p) => p.developerId === developerId).map((p) => toSummary(c, p, mode));
    },
    async listAllSlugs() {
      const c = await load();
      const latest = new Map<string, string>();
      c.projects.forEach((p) => {
        const cur = latest.get(p.developerId) ?? '';
        if (p.updatedAt > cur) latest.set(p.developerId, p.updatedAt);
      });
      return c.developers.map((d) => ({
        slug: d.slug,
        updatedAt: latest.get(d.id) ?? new Date().toISOString(),
      }));
    },
  };
}
