/**
 * `bun run rera:refresh`: reads GujRERA again for every draft with a registration, filling what is
 * empty (the admin's "Fetch from GujRERA"). Published projects are read only when named:
 * `bun run rera:refresh Regalia`.
 */
import { fetchFromRera } from '../data/admin/import';
import { getProject, listProjects } from '../data/admin/projects';
import { getDb } from '../data/db/client';

const named = process.argv.slice(2);
for (const p of await listProjects()) {
  const found = await getProject(p.id);
  if (!found?.rera.length) continue;
  const draft = found.project.publishStatus !== 'published';
  if (named.length ? !named.includes(found.project.name) : !draft) continue;
  try {
    const { filled } = await fetchFromRera(p.id, null);
    console.log('ok ', found.project.name, filled.join(', ') || 'nothing was empty');
  } catch (cause) {
    console.log('not', found.project.name, '-', cause instanceof Error ? cause.message : cause);
  }
}
await getDb().sql.end();
