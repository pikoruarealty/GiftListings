/** Hindi and Gujarati for the admin screens. Server only, after `requireAdmin`. */
import 'server-only';
import { asc, eq } from 'drizzle-orm';
import { projectStrings, tidyTranslations, type Source } from '@/lib/translate/strings';
import { getDb } from '../db/client';
import * as t from '../db/schema';
import type { Translations } from '../types';

const db = () => getDb().db;

export interface ProjectLanguages {
  sources: Source[];
  translations: Translations;
}

export async function projectLanguages(id: string): Promise<ProjectLanguages | null> {
  const [project] = await db().select().from(t.projects).where(eq(t.projects.id, id));
  if (!project) return null;
  const [faqs, chosen, nearby] = await Promise.all([
    db().select().from(t.faqs).where(eq(t.faqs.projectId, id)).orderBy(asc(t.faqs.sort)),
    db()
      .select({ custom: t.projectAmenities.customLabel, name: t.amenities.name })
      .from(t.projectAmenities)
      .leftJoin(t.amenities, eq(t.projectAmenities.amenityId, t.amenities.id))
      .where(eq(t.projectAmenities.projectId, id))
      .orderBy(asc(t.projectAmenities.seq)),
    db()
      .select({ name: t.nearbyPlaces.name })
      .from(t.nearbyPlaces)
      .where(eq(t.nearbyPlaces.projectId, id))
      .orderBy(asc(t.nearbyPlaces.distanceKm)),
  ]);
  return {
    sources: projectStrings({
      ...project,
      faqs,
      amenities: chosen.flatMap((a) => a.name ?? a.custom ?? []),
      nearby: nearby.map((n) => n.name),
    }),
    translations: project.translations,
  };
}

/** Saves what was typed for this project's words. It reaches the site when published. */
export async function saveProjectLanguages(id: string, entries: Translations): Promise<void> {
  const found = await projectLanguages(id);
  if (!found) return;
  await db()
    .update(t.projects)
    .set({
      translations: tidyTranslations(
        entries,
        found.sources.map((s) => s.text),
      ),
      updatedAt: new Date(),
    })
    .where(eq(t.projects.id, id));
}

export interface NameRow {
  /** "p:<id>" for a project's name, "d:<id>" a developer's, "a:<id>" their description. */
  key: string;
  group: 'Projects' | 'Developers' | 'Developer descriptions';
  source: Source;
  hi: string;
  gu: string;
}

export async function nameRows(): Promise<NameRow[]> {
  const [projects, developers] = await Promise.all([
    db()
      .select({ id: t.projects.id, name: t.projects.name, translations: t.projects.translations })
      .from(t.projects)
      .orderBy(asc(t.projects.name)),
    db().select().from(t.developers).orderBy(asc(t.developers.name)),
  ]);
  const row = (
    key: string,
    group: NameRow['group'],
    source: Source,
    translations: Translations,
  ): NameRow => ({
    key,
    group,
    source,
    hi: translations[source.text]?.hi ?? '',
    gu: translations[source.text]?.gu ?? '',
  });
  return [
    ...projects.map((p) =>
      row(`p:${p.id}`, 'Projects', { text: p.name, kind: 'name' }, p.translations),
    ),
    ...developers.map((d) =>
      row(`d:${d.id}`, 'Developers', { text: d.name, kind: 'name' }, d.translations),
    ),
    ...developers.flatMap((d) =>
      d.about
        ? [
            row(
              `a:${d.id}`,
              'Developer descriptions',
              { text: d.about, kind: 'overview' },
              d.translations,
            ),
          ]
        : [],
    ),
  ];
}

/** Saves names. A project's goes live with publish; a developer's at once. */
export async function saveNames(
  values: { key: string; hi: string; gu: string }[],
): Promise<number> {
  const rows = new Map((await nameRows()).map((r) => [r.key, r]));
  const changed = values.flatMap((v) => {
    const row = rows.get(v.key);
    return row && (row.hi !== v.hi.trim() || row.gu !== v.gu.trim()) ? [{ ...v, row }] : [];
  });
  for (const { key, hi, gu, row } of changed) {
    const id = key.slice(2);
    const table = key.startsWith('p:') ? t.projects : t.developers;
    const [record] = await db()
      .select({ translations: table.translations })
      .from(table)
      .where(eq(table.id, id));
    if (!record) continue;
    const next = { ...record.translations, [row.source.text]: { hi, gu } };
    await db()
      .update(table)
      .set({
        translations: tidyTranslations(next, Object.keys(next)),
        ...(table === t.projects ? { updatedAt: new Date() } : {}),
      })
      .where(eq(table.id, id));
  }
  return changed.length;
}
