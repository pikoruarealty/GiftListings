// MOCK-DATA: beside the sample files. Takes every sample project, developer, price and list out,
// so the local database is filled with real data only.
import type { CatalogTables } from '../catalog/catalog';

export function withoutSamples(all: CatalogTables, realProjectIds: string[]): CatalogTables {
  const keep = new Set(realProjectIds);
  const own = <T extends { projectId: string | null }>(list: T[]) =>
    list.filter((r) => r.projectId !== null && keep.has(r.projectId));
  const projects = all.projects.filter((p) => keep.has(p.id));
  const developers = new Set(projects.map((p) => p.developerId));
  return {
    ...all,
    projects,
    developers: all.developers.filter((d) => developers.has(d.id)),
    rera: own(all.rera),
    towers: own(all.towers),
    configurations: own(all.configurations),
    floorGroups: own(all.floorGroups),
    projectAmenities: own(all.projectAmenities),
    nearby: own(all.nearby),
    faqs: own(all.faqs),
    media: own(all.media),
    documents: own(all.documents),
    paymentPlans: [],
    paymentPlanProjects: [],
    installments: [],
    featured: own(all.featured),
    // "Popular" needs real searches behind it; nothing records them yet.
    popularSearches: { residential: [], commercial: [] },
  };
}
