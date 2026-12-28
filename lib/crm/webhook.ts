/** Whether a report really comes from the CRM (its spec, "Verify each delivery"). */
import { createHmac, timingSafeEqual } from 'node:crypto';

const TOLERANCE_SEC = 300;

export function crmSignatureIsValid(
  timestamp: string | null,
  signature: string | null,
  rawBody: Uint8Array,
  secret: string | undefined,
  now = Date.now(),
): boolean {
  if (!secret || !timestamp || !/^\d+$/.test(timestamp)) return false;
  if (Math.abs(Math.floor(now / 1000) - Number(timestamp)) > TOLERANCE_SEC) return false;
  if (!signature || !/^sha256=[a-f0-9]{64}$/.test(signature)) return false;
  const expected = createHmac('sha256', secret).update(`${timestamp}.`).update(rawBody).digest();
  return timingSafeEqual(expected, Buffer.from(signature.slice(7), 'hex'));
}
