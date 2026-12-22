// MOCK-DATA: unsigned token anyone can forge. Replace with a real server session.
import type { VerificationToken } from '../types';

/**
 * Mock verification tokens are self-describing ("mock.<phone>.<expiryMs>") so the
 * server-side project repository can validate what the browser-side OTP mock
 * issued, with no shared state. Real tokens are opaque and checked server-side.
 */
export function issueMockToken(
  phoneE164: string,
  ttlMs: number,
  now = Date.now(),
): VerificationToken {
  const expiresAt = now + ttlMs;
  return {
    value: `mock.${phoneE164}.${expiresAt}`,
    phoneE164,
    expiresAt: new Date(expiresAt).toISOString(),
  };
}

export function isValidMockToken(
  token: VerificationToken | null | undefined,
  now = Date.now(),
): boolean {
  if (!token) return false;
  const match = /^mock\.(\+\d{8,15})\.(\d+)$/.exec(token.value);
  if (!match) return false;
  return match[1] === token.phoneE164 && Number(match[2]) > now;
}

export class UnverifiedError extends Error {
  constructor() {
    super('A verified phone number is required for this request.');
    this.name = 'UnverifiedError';
  }
}
