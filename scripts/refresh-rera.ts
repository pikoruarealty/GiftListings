/**
 * `bun run rera:refresh`: reads GujRERA again for every draft with a registration, filling empty
 * building facts, dates and declared facilities. Published projects are read only when named:
 * `bun run rera:refresh Regalia`.
 */
import { refreshFromRera } from '../data/admin/import';
import { getProject, listProjects } from '../data/admin/projects';
import { getDb } from '../data/db/client';

const named = process.argv.slice(2);
for (const p of await listProjects()) {
  const found = await getProject(p.id);
  if (!found?.rera.length) continue;
  const draft = found.project.publishStatus !== 'published';
  if (named.length ? !named.includes(found.project.name) : !draft) continue;
  try {
    await refreshFromRera(p.id);
    const after = (await getProject(p.id))!.project.facts;
    console.log('ok ', found.project.name, JSON.stringify(after));
  } catch (cause) {
    console.log('not', found.project.name, '-', cause instanceof Error ? cause.message : cause);
  }
}
await getDb().sql.end();
