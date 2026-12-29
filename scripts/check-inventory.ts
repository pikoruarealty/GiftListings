/**
 * Reads the units of every registration from GujRERA now; the `jobs` service does this daily.
 *
 *   bun run inventory:check [--accept] [project name ...]
 *
 * `--accept` also uses a filing that was held back: look at why it was held first.
 */
import { getDb } from '../data/db/client';
import { inventoryRegistrations } from '../data/db/inventory';
import { checkInventory, summaryText } from '../data/inventory/check';

const args = process.argv.slice(2);
const accept = args.includes('--accept');
const named = args.filter((a) => a !== '--accept');
const projectIds = named.length
  ? (await inventoryRegistrations()).filter((r) => named.includes(r.name)).map((r) => r.projectId)
  : undefined;
console.log(summaryText(await checkInventory({ projectIds, accept })));
await getDb().sql.end();
