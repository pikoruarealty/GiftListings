/**
 * Removes personal data whose time is up (lib/config/privacy): people two years after their last
 * contact, or one year after it when they asked to be deleted; old one-time codes and access
 * records. Run it daily on the server. `--dry-run` only counts.
 *
 *   bun run privacy:retention [--dry-run]
 */
import { getDb } from '../data/db/client';
import { applyRetention } from '../data/db/privacy';

const dryRun = process.argv.includes('--dry-run');
const { erased } = await applyRetention({ dryRun });
console.log(dryRun ? `${erased} people are due to be erased.` : `Erased ${erased} people.`);
await getDb().sql.end();
