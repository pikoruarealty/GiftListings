/**
 * The signed session a visitor gets after their one-time code. Server only: the browser holds the
 * token but cannot make or change one. `verified` is true only when a real code was sent, so a
 * test code never proves a number.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';
import type { VerificationToken } from '@/data/types';

export interface Session {
  phoneE164: string;
  expiresAtMs: number;
  verified: boolean;
}

// MOCK-DATA: signs test-mode sessions only. A real provider requires SESSION_SECRET.
const TEST_SECRET = 'giftcitydekho-test-mode-only';

/** A provider that really delivers to the number. `console` and none are test mode. */
export function sendsRealCodes(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.SMS_PROVIDER === 'whatsapp' || env.SMS_PROVIDER === '2factor';
}

export function sessionSecret(env: NodeJS.ProcessEnv = process.env): string {
  if (env.SESSION_SECRET && env.SESSION_SECRET.length >= 32) return env.SESSION_SECRET;
  if (sendsRealCodes(env)) throw new Error('SESSION_SECRET (32 characters or more) is not set.');
  return TEST_SECRET;
}

export const hmac = (value: string, secret: string): string =>
  createHmac('sha256', secret).update(value).digest('base64url');

export function sameText(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function signSession(session: Session, secret: string): VerificationToken {
  const body = `s1.${session.phoneE164}.${session.expiresAtMs}.${session.verified ? 1 : 0}`;
  return {
    value: `${body}.${hmac(body, secret)}`,
    phoneE164: session.phoneE164,
    expiresAt: new Date(session.expiresAtMs).toISOString(),
  };
}

export function readSession(
  token: VerificationToken | null | undefined,
  secret: string,
  now = Date.now(),
): Session | null {
  if (typeof token?.value !== 'string') return null;
  const match = /^(s1\.(\+\d{8,15})\.(\d+)\.([01]))\.([\w-]+)$/.exec(token.value);
  if (!match || !sameText(match[5]!, hmac(match[1]!, secret))) return null;
  const session = {
    phoneE164: match[2]!,
    expiresAtMs: Number(match[3]),
    verified: match[4] === '1',
  };
  return session.phoneE164 === token.phoneE164 && session.expiresAtMs > now ? session : null;
}
