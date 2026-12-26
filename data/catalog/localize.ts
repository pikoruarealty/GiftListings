/**
 * The catalogue in the visitor's language: each record's own words replaced where someone has
 * approved a translation, English everywhere else. The screens need not know.
 */
import { inLanguage } from '@/lib/translate/strings';
import type { Language } from '@/lib/config/consent';
import { buildCatalog, type Catalog } from './catalog';

export function localizeCatalog(catalog: Catalog, language: Language): Catalog {
  if (language === 'en') return catalog;
  const translations = new Map(catalog.projects.map((p) => [p.id, p.translations]));
  const of = (projectId: string | null, english: string) =>
    inLanguage(translations.get(projectId ?? ''), english, language);

  const { index, ...tables } = catalog;
  return buildCatalog({
    ...tables,
    developers: catalog.developers.map((d) => ({
      ...d,
      nameEn: d.name,
      name: inLanguage(d.translations, d.name, language),
      about: d.about && inLanguage(d.translations, d.about, language),
    })),
    projects: catalog.projects.map((p) => ({
      ...p,
      nameEn: p.name,
      name: of(p.id, p.name),
      addressText: p.addressText && of(p.id, p.addressText),
      overview: of(p.id, p.overview),
      highlights: p.highlights.map((line) => of(p.id, line)),
      specifications: p.specifications.map((group) => ({
        title: of(p.id, group.title),
        lines: group.lines.map((line) => of(p.id, line)),
      })),
    })),
    faqs: catalog.faqs.map((f) => ({
      ...f,
      question: of(f.projectId, f.question),
      answer: of(f.projectId, f.answer),
    })),
    nearby: catalog.nearby.map((n) => ({ ...n, name: of(n.projectId, n.name) })),
    projectAmenities: catalog.projectAmenities.map((a) => {
      const english = a.amenityId ? index.amenity.get(a.amenityId)?.name : a.customLabel;
      const shown = english ? of(a.projectId, english) : undefined;
      return { ...a, shownLabel: shown === english ? undefined : shown };
    }),
  });
}
