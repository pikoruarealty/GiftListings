import type { DeveloperRepository } from '../repositories/developer-repository';
import { projectsInMode, toSummary } from './assemble';
import type { LoadCatalog } from './catalog';
import type { DeveloperRow } from './rows';

/**
 * What a page is given: not the stored translations behind the name, and never the developer's own
 * website (user, 2027-01-02).
 */
const open = ({ id, slug, name, logoUrl, about }: DeveloperRow) => ({
  id,
  slug,
  name,
  logoUrl,
  about,
});

export function createDeveloperRepository(load: LoadCatalog): DeveloperRepository {
  return {
    async list() {
      const c = await load();
      return c.developers.map((d) => ({
        ...open(d),
        publishedProjectCount: c.projects.filter((p) => p.developerId === d.id).length,
      }));
    },
    async getBySlug(slug) {
      const found = (await load()).developers.find((d) => d.slug === slug);
      return found ? open(found) : null;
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
