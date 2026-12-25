/**
 * Run at the end of `bun run db:migrate`: a project that is already on the site and has no
 * published copy gets one, so later edits wait to be published.
 */
import { getDb } from '../data/db/client';
import { keepMissingCopies } from '../data/db/live';

const made = await keepMissingCopies();
if (made) console.log(`Kept the published copy of ${made} project(s).`);
await getDb().sql.end();
