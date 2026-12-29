/**
 * Sends the day's messages: updates published for the projects people follow, then projects that
 * newly match what someone asked to be told about. Run it once a day on the server.
 * `--dry-run` only counts.
 *
 *   bun run alerts:send [--dry-run]
 */
import { createAlertDeps } from '../data/alerts';
import { EMAILS_PER_RUN, runAlerts } from '../data/alerts/service';
import { getDb } from '../data/db/client';
import { createFollowDeps } from '../data/follows';
import { runFollows } from '../data/follows/service';

const dryRun = process.argv.includes('--dry-run');
const line = (what: string, { sent, failed }: { sent: number; failed: number }) =>
  dryRun
    ? `${sent} ${what} are due.`
    : `Sent ${sent} ${what}${failed ? `, ${failed} failed` : ''}.`;

const follows = await runFollows(createFollowDeps(), { dryRun });
console.log(line('project updates', follows));
const alerts = await runAlerts(createAlertDeps(), {
  dryRun,
  emailBudget: EMAILS_PER_RUN - follows.emails,
});
console.log(line('alerts', alerts));
await getDb().sql.end();
