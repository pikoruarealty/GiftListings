/** `bun run gift:import`: drafts and zone marks from GIFT City's own building list. */
import { importOfficial } from '../data/admin/official';
import { getDb } from '../data/db/client';
import { readOfficialBuildings } from '../lib/gift-city/occupancy';

const result = await importOfficial(await readOfficialBuildings());
console.log(JSON.stringify(result, null, 2));
await getDb().sql.end();
