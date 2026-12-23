import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Meta's WhatsApp webhook (owner, 2026-11-01). Two jobs only:
 *
 * - The subscription check: Meta calls the callback URL with `hub.mode=subscribe`,
 *   `hub.verify_token` and `hub.challenge`, and expects the challenge back when
 *   the token is ours (`WHATSAPP_WEBHOOK_VERIFY_TOKEN`).
 * - Delivery reports: a sign-in code Meta could not deliver (the number is not
 *   on WhatsApp, the template was paused) is logged, with the number masked, so
 *   a failing route is seen. Each report is signed with the app secret
 *   (`X-Hub-Signature-256`, HMAC-SHA256 of the raw body); an unsigned or
 *   wrongly signed one is ignored. Nothing is stored.
 */

/** The challenge to answer with, or null when the request is not ours. */
export const verifySubscription = (
  params: URLSearchParams,
  verifyToken: string | undefined,
): string | null => {
  if (!verifyToken) return null;
  const token = params.get('hub.verify_token') ?? '';
  const challenge = params.get('hub.challenge');
  if (params.get('hub.mode') !== 'subscribe' || challenge === null) return null;
  const a = Buffer.from(token);
  const b = Buffer.from(verifyToken);
  return a.length === b.length && timingSafeEqual(a, b) ? challenge : null;
};

/** Whether `X-Hub-Signature-256` is the app secret's signature of `rawBody`. */
export const signatureIsValid = (
  rawBody: string,
  header: string | null,
  appSecret: string | undefined,
): boolean => {
  if (!appSecret || !header?.startsWith('sha256=')) return false;
  const expected = createHmac('sha256', appSecret).update(rawBody, 'utf8').digest('hex');
  const given = header.slice('sha256='.length);
  const a = Buffer.from(given, 'hex');
  const b = Buffer.from(expected, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
};

export interface FailedDelivery {
  recipient: string;
  /** Meta's error codes, e.g. 131026 (not on WhatsApp). */
  codes: number[];
}

/** The failed deliveries a report carries; anything else in it is ignored. */
export const failedDeliveries = (body: unknown): FailedDelivery[] => {
  const failures: FailedDelivery[] = [];
  const entries = (body as { entry?: unknown })?.entry;
  for (const entry of Array.isArray(entries) ? entries : []) {
    const changes = (entry as { changes?: unknown })?.changes;
    for (const change of Array.isArray(changes) ? changes : []) {
      const statuses = (change as { value?: { statuses?: unknown } })?.value?.statuses;
      for (const status of Array.isArray(statuses) ? statuses : []) {
        const record = status as {
          status?: unknown;
          recipient_id?: unknown;
          errors?: unknown;
        };
        if (record.status !== 'failed') continue;
        failures.push({
          recipient: typeof record.recipient_id === 'string' ? record.recipient_id : '',
          codes: (Array.isArray(record.errors) ? record.errors : [])
            .map((error) => (error as { code?: unknown })?.code)
            .filter((code): code is number => typeof code === 'number'),
        });
      }
    }
  }
  return failures;
};
