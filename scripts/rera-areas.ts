/**
 * `bun run rera:areas`: reads GujRERA again for every project with a registration and adds the
 * balcony and terrace area beside the carpet areas already saved from it (see
 * `lib/rera/rera-area`). Nothing else changes and nothing is published. Free, and safe to run
 * again. `bun run rera:areas Regalia` reads only those named.
 */
import { getProject, listProjects } from '../data/admin/projects';
import { getDb } from '../data/db/client';
import { saveReraAreas, saveUnitBalconies } from '../data/db/rera-area';
import { fillDeps } from '../data/admin/import';
import { idFromPageUrl } from '../data/inventory/check';
import { sqftOf } from '../lib/rera/rera-area';
import type { ListedUnit } from '../lib/rera/unit-list';

const named = process.argv.slice(2);
const deps = fillDeps();
const toPublish: string[] = [];

for (const p of await listProjects()) {
  const found = await getProject(p.id);
  if (!found?.rera.length) continue;
  const { name, projectType, publishStatus } = found.project;
  if (named.length && !named.includes(name)) continue;
  try {
    const all: ListedUnit[] = [];
    let stored = 0;
    for (const held of found.rera) {
      const { units } = await deps.read(
        held.registrationNo,
        idFromPageUrl(held.sourceUrl) ?? undefined,
      );
      if (!units.length) console.log('    ', name, '- GujRERA gave no unit list');
      all.push(...units);
      stored += await saveUnitBalconies(held.registrationNo, projectType, units);
    }
    const saved = await saveReraAreas(p.id, all);
    const withBalcony = all.filter((u) => u.balconySqm && sqftOf(u.balconySqm) > 0).length;
    console.log(
      'ok ',
      name,
      `- ${withBalcony} of ${all.length} units have a balcony or terrace filed; saved on ${saved.types} unit type(s), ${saved.floors} floor row(s), ${stored} listed unit(s)`,
    );
    if (publishStatus === 'published' && (saved.types || saved.floors)) toPublish.push(name);
  } catch (cause) {
    console.log('not', name, '-', cause instanceof Error ? cause.message : cause);
  }
}

if (toPublish.length) {
  console.log(`\nPress "Publish changes" in the admin for: ${toPublish.join(', ')}`);
}
await getDb().sql.end();
