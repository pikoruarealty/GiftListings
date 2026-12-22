// MOCK-DATA: accepts a fixed code and sends nothing. Replace before launch.
import type { OtpService } from '../repositories/otp-service';
import { issueMockToken } from './token';

/** The mock accepts this code. Nothing is ever sent. */
export const MOCK_OTP_CODE = '123456';
const OTP_TTL_MS = 5 * 60_000;
/** A year: a visitor is asked for a code once per device. */
const TOKEN_TTL_MS = 365 * 24 * 60 * 60_000;
const MAX_ATTEMPTS = 5;

interface Challenge {
  phoneE164: string;
  expiresAt: number;
  attempts: number;
}

const challenges = new Map<string, Challenge>();

export const mockOtpService: OtpService = {
  async requestOtp({ phoneE164 }) {
    const challengeId = `chl-${Math.random().toString(36).slice(2, 10)}`;
    const expiresAt = Date.now() + OTP_TTL_MS;
    challenges.set(challengeId, { phoneE164, expiresAt, attempts: 0 });
    if (process.env.NODE_ENV !== 'production') {
      console.info(`[mock OTP] no SMS sent. Use code ${MOCK_OTP_CODE}.`);
    }
    return { challengeId, expiresAt: new Date(expiresAt).toISOString(), resendAfterSec: 30 };
  },

  async verifyOtp({ challengeId, code }) {
    const c = challenges.get(challengeId);
    if (!c || c.expiresAt < Date.now()) return { ok: false, reason: 'expired' };
    if (c.attempts >= MAX_ATTEMPTS) return { ok: false, reason: 'too_many_attempts' };
    c.attempts += 1;
    if (code !== MOCK_OTP_CODE) return { ok: false, reason: 'wrong_code' };
    challenges.delete(challengeId);
    return { ok: true, token: issueMockToken(c.phoneE164, TOKEN_TTL_MS) };
  },
};
