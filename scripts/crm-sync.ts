/**
 * Sends waiting leads, opt-outs and deletion requests to the CRM and checks open statuses. Run it
 * every few minutes on the server. `--health` only checks the address and key; `--dry-run` only
 * counts what is waiting.
 *
 *   bun run crm:sync [--health | --dry-run]
 */
import { createCrmDeps } from '../data/crm';
import { runCrmSync } from '../data/crm/sync';
import { getDb } from '../data/db/client';

const deps = createCrmDeps();
if (!deps) {
  console.log('The CRM is not set up: CRM_URL, CRM_API_SECRET and DATABASE_URL are needed.');
} else if (process.argv.includes('--health')) {
  const reply = await deps.call({ method: 'GET', path: '/health' });
  console.log(`CRM answers: ${reply.status} (${reply.environment}).`);
} else if (process.argv.includes('--dry-run')) {
  const [leads, changes, optOuts, erasures] = await Promise.all([
    deps.store.pendingLeads(1000),
    deps.store.visitChanges(1000),
    deps.store.optOutsToSend(1000),
    deps.store.erasuresToSend(1000),
  ]);
  console.log(
    `Waiting: ${leads.length} leads and visits, ${changes.length} visit changes, ${optOuts.length} opt-outs, ${erasures.length} deletion requests.`,
  );
} else {
  const r = await runCrmSync(deps);
  console.log(
    `Sent ${r.sent}, refused ${r.refused}, visit changes ${r.changes}, opt-outs ${r.optOuts}, deletion requests ${r.erasures}, checked ${r.checked}${r.stopped ? `. Stopped: ${r.stopped}` : '.'}`,
  );
  if (r.stopped) process.exitCode = 1;
}
await getDb().sql.end();
