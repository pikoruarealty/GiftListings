/** The CRM sync wired to the database. Server only. Null while the CRM is not set up. */
import { crmConfig, crmRequest } from '@/lib/crm/client';
import { log } from '@/lib/ops/log';
import { createDbCrmStore } from '../db/crm';
import { runCrmSync, type CrmDeps } from './sync';

export function createCrmDeps(env: NodeJS.ProcessEnv = process.env): CrmDeps | null {
  const config = env.DATABASE_URL ? crmConfig(env) : null;
  return config
    ? { store: createDbCrmStore(), call: (request) => crmRequest(config, request) }
    : null;
}

/** Sends what is waiting, right after a visitor's action. The daily-and-often job retries. */
export async function sendWaitingToCrm(): Promise<void> {
  const deps = createCrmDeps();
  if (!deps) return;
  try {
    await runCrmSync(deps, { check: false });
  } catch {
    // Not the visitor's problem, and nothing about them is logged.
    log('error', 'crm_send_failed');
  }
}
