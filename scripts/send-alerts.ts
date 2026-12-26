/**
 * Sends today's alerts: projects that newly match what someone asked to be told about. Run it
 * once a day on the server. `--dry-run` only counts.
 *
 *   bun run alerts:send [--dry-run]
 */
import { createAlertDeps } from '../data/alerts';
import { runAlerts } from '../data/alerts/service';
import { getDb } from '../data/db/client';

const dryRun = process.argv.includes('--dry-run');
const { sent, failed } = await runAlerts(createAlertDeps(), { dryRun });
console.log(
  dryRun ? `${sent} alerts are due.` : `Sent ${sent} alerts${failed ? `, ${failed} failed` : ''}.`,
);
await getDb().sql.end();
