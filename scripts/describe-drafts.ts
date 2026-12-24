/** `bun run drafts:describe`: a first description for every draft that has none. */
import { describeDraft } from '../data/admin/describe';
import { listProjects } from '../data/admin/projects';
import { getDb } from '../data/db/client';

let written = 0;
for (const p of await listProjects()) if (await describeDraft(p.id)) written++;
console.log(`Wrote ${written} descriptions.`);
await getDb().sql.end();
