import { describe, expect, it } from 'vitest';
import { loadMockCatalog } from '../mock/catalog';
import { createProjectRepository } from './project-repository';
import { buildCatalog } from './catalog';
import { localizeCatalog } from './localize';

async function translated() {
  const raw = await loadMockCatalog();
  const first = raw.projects[0]!;
  const amenity = raw.projectAmenities.find((a) => a.projectId === first.id)!;
  const amenityName = amenity.amenityId
    ? raw.index.amenity.get(amenity.amenityId)!.name
    : amenity.customLabel!;
  const { index, ...tables } = raw;
  void index;
  const catalog = buildCatalog({
    ...tables,
    projects: tables.projects.map((p) =>
      p.id === first.id
        ? {
            ...p,
            translations: {
              [p.name]: { hi: 'ऑरेलिया' },
              [p.overview]: { hi: 'परिचय' },
              [amenityName]: { hi: 'सुविधा' },
            },
          }
        : p,
    ),
  });
  return { catalog, first, amenityName };
}

describe('the catalogue in another language', () => {
  it('shows what is translated and leaves the rest in English', async () => {
    const { catalog, first, amenityName } = await translated();
    const projects = createProjectRepository(
      async () => localizeCatalog(catalog, 'hi'),
      () => false,
    );
    const detail = (await projects.getBySlug(first.slug))!;
    expect(detail.name).toBe('ऑरेलिया');
    expect(detail.overview).toBe('परिचय');
    expect(detail.highlights).toEqual(first.highlights);
    // The English name of an amenity stays, for its icon and filters.
    const amenity = detail.amenities.find((a) => a.label === amenityName)!;
    expect(amenity.shown).toBe('सुविधा');
  });

  it('finds a project by either name, and changes nothing for English', async () => {
    const { catalog, first } = await translated();
    const hindi = createProjectRepository(
      async () => localizeCatalog(catalog, 'hi'),
      () => false,
    );
    for (const text of ['ऑरेलिया', first.name]) {
      const found = await hindi.list({ mode: 'residential', text, pageSize: 50 });
      expect(found.items.map((p) => p.slug)).toContain(first.slug);
    }
    expect(localizeCatalog(catalog, 'en')).toBe(catalog);
  });
});
