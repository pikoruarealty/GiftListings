/**
 * Calls to PIKORUA's CRM (GIFT_LISTINGS_API_CRM.md, the CRM's own spec). Server only. Nothing
 * here logs a body: every field is personal data.
 */
import { log } from '@/lib/ops/log';

const TIMEOUT_MS = 10_000;

export interface CrmConfig {
  url: string;
  secret: string;
}

/**
 * Null while CRM_URL and CRM_API_SECRET are not set. Outside the live site only the sandbox is
 * accepted, so a developer's test lead can never land among real ones.
 */
export function crmConfig(env: NodeJS.ProcessEnv = process.env): CrmConfig | null {
  const url = env.CRM_URL?.trim().replace(/\/+$/, '');
  const secret = env.CRM_API_SECRET?.trim();
  if (!url || !secret || !url.startsWith('https://')) return null;
  if (env.NODE_ENV !== 'production' && !url.endsWith('-sandbox')) {
    log('warn', 'crm_off', { reason: 'outside the live site CRM_URL must be the sandbox' });
    return null;
  }
  return { url, secret };
}

/**
 * 'retry': try again later. 'refused': this submission will never be taken. 'setup': the key or
 * address is wrong, so nothing will go until someone fixes it.
 */
export type CrmFailure = 'retry' | 'refused' | 'setup';

export class CrmError extends Error {
  constructor(
    public readonly kind: CrmFailure,
    message: string,
    public readonly status?: number,
  ) {
    super(message);
  }
}

function failureOf(status: number): CrmFailure {
  if (status === 429 || status >= 500) return 'retry';
  if (status === 401 || status === 403) return 'setup';
  return 'refused';
}

export interface CrmRequest {
  method: 'GET' | 'POST' | 'PATCH';
  path: string;
  body?: unknown;
  /** The submission's id, so a repeat is not a second lead. */
  idempotencyKey?: string;
  /** Shorter for a read a page is waiting on. */
  timeoutMs?: number;
}

export async function crmRequest(
  { url, secret }: CrmConfig,
  { method, path, body, idempotencyKey, timeoutMs = TIMEOUT_MS }: CrmRequest,
  send: typeof fetch = fetch,
): Promise<Record<string, unknown>> {
  let response: Response;
  try {
    response = await send(`${url}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${secret}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(timeoutMs),
      cache: 'no-store',
    });
  } catch {
    throw new CrmError('retry', 'The CRM could not be reached');
  }
  const reply = (await response.json().catch(() => null)) as {
    error?: { code?: string; message?: string; field?: string };
  } | null;
  if (!response.ok) {
    // The CRM's own words: a code and a field name, never what was sent.
    const why = [reply?.error?.code, reply?.error?.field].filter(Boolean).join(' ');
    throw new CrmError(
      failureOf(response.status),
      `${response.status}${why ? ` ${why}` : ''}`,
      response.status,
    );
  }
  if (!reply || typeof reply !== 'object') {
    throw new CrmError('retry', 'The CRM sent something that could not be read');
  }
  return reply as Record<string, unknown>;
}
