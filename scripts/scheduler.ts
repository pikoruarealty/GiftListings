/**
 * Keeps the site's outside figures up to date (`data/jobs`). Runs for as long as the server does,
 * as the `jobs` service of compose.prod.yml.
 *
 *   bun run jobs           looks every 15 minutes for what is due
 *   bun run jobs --once    runs what is due and stops
 */
import { getDb } from '../data/db/client';
import { runDueJobs } from '../data/jobs';

const WAIT_MS = 15 * 60_000;
const once = process.argv.includes('--once');

// `docker stop` sends this; nothing here is left half done that the next run does not redo.
process.on('SIGTERM', () => process.exit(0));

do {
  try {
    for (const line of await runDueJobs()) console.log(new Date().toISOString(), line);
  } catch (cause) {
    console.error(new Date().toISOString(), cause instanceof Error ? cause.message : cause);
  }
  if (!once) await new Promise((done) => setTimeout(done, WAIT_MS));
} while (!once);

await getDb().sql.end();
