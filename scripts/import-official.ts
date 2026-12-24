/**
 * `bun run gift:import`: drafts and zone marks from GIFT City's own building list. Name the plots
 * of unfinished buildings to bring those in too: `bun run gift:import 13C 14B`.
 */
import { importOfficial } from '../data/admin/official';
import { getDb } from '../data/db/client';
import { readOfficialBuildings } from '../lib/gift-city/occupancy';

const plots = process.argv.slice(2);
const result = await importOfficial(await readOfficialBuildings(plots), plots);
console.log(JSON.stringify(result, null, 2));
await getDb().sql.end();
