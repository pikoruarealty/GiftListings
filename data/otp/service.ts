/**
 * One-time codes, checked on the server. With no SMS provider the site is in test mode: nothing
 * is sent, one fixed code works, and the session it gives proves nothing about the number.
 */
import { randomInt, randomUUID } from 'node:crypto';
import { hmac, sameText, signSession } from '@/lib/session';
import type { OtpService } from '../repositories/otp-service';
import type { OtpPurpose } from '../types';

// MOCK-DATA: the only code accepted in test mode. Replaced by setting SMS_PROVIDER.
export const TEST_CODE = '123456';

const CODE_TTL_MS = 5 * 60_000;
/** A year: a visitor is asked for a code once per device. */
const SESSION_TTL_MS = 365 * 24 * 60 * 60_000;
const MAX_ATTEMPTS = 5;
/** Real messages cost money and can be used to pester someone. */
const SEND_LIMITS = [
  { windowMs: 10 * 60_000, max: 3 },
  { windowMs: 24 * 60 * 60_000, max: 10 },
];

export interface Challenge {
  id: string;
  phoneE164: string;
  purpose: OtpPurpose;
  codeHash: string;
  expiresAt: number;
  createdAt: number;
  attempts: number;
  usedAt: number | null;
}

export interface ChallengeStore {
  countSince(phoneE164: string, since: number): Promise<number>;
  create(challenge: Omit<Challenge, 'id' | 'attempts' | 'usedAt'>): Promise<string>;
  /** Counts one try and returns the challenge as it now is, or null. */
  attempt(id: string): Promise<Challenge | null>;
  markUsed(id: string): Promise<void>;
}

/** For the site without a database, and for tests. */
export function createMemoryChallengeStore(): ChallengeStore {
  const held = new Map<string, Challenge>();
  return {
    async countSince(phoneE164, since) {
      return [...held.values()].filter((c) => c.phoneE164 === phoneE164 && c.createdAt > since)
        .length;
    },
    async create(challenge) {
      const id = randomUUID();
      held.set(id, { ...challenge, id, attempts: 0, usedAt: null });
      return id;
    },
    async attempt(id) {
      const challenge = held.get(id);
      if (!challenge) return null;
      challenge.attempts += 1;
      return { ...challenge };
    },
    async markUsed(id) {
      const challenge = held.get(id);
      if (challenge) challenge.usedAt = Date.now();
    },
  };
}

export interface OtpOptions {
  store: ChallengeStore;
  /** Delivers a code to the number. Null: test mode. */
  send: ((phoneE164: string, code: string) => Promise<void>) | null;
  secret: () => string;
  now?: () => number;
}

export function createOtpService({
  store,
  send,
  secret,
  now = Date.now,
}: OtpOptions): Pick<OtpService, 'requestOtp' | 'verifyOtp'> {
  const hash = (phoneE164: string, code: string) => hmac(`${phoneE164}:${code}`, secret());
  return {
    async requestOtp({ phoneE164, purpose }) {
      const at = now();
      if (send) {
        for (const { windowMs, max } of SEND_LIMITS) {
          if ((await store.countSince(phoneE164, at - windowMs)) >= max) {
            throw new Error('Too many codes asked for.');
          }
        }
      }
      const code = send ? String(randomInt(0, 1_000_000)).padStart(6, '0') : TEST_CODE;
      const expiresAt = at + CODE_TTL_MS;
      const challengeId = await store.create({
        phoneE164,
        purpose,
        codeHash: hash(phoneE164, code),
        expiresAt,
        createdAt: at,
      });
      await send?.(phoneE164, code);
      return { challengeId, expiresAt: new Date(expiresAt).toISOString(), resendAfterSec: 30 };
    },

    async verifyOtp({ challengeId, code }) {
      const challenge = await store.attempt(challengeId);
      if (!challenge || challenge.usedAt || challenge.expiresAt < now()) {
        return { ok: false, reason: 'expired' };
      }
      if (challenge.attempts > MAX_ATTEMPTS) return { ok: false, reason: 'too_many_attempts' };
      if (!sameText(hash(challenge.phoneE164, code), challenge.codeHash)) {
        return { ok: false, reason: 'wrong_code' };
      }
      await store.markUsed(challengeId);
      return {
        ok: true,
        token: signSession(
          {
            phoneE164: challenge.phoneE164,
            expiresAtMs: now() + SESSION_TTL_MS,
            verified: !!send,
          },
          secret(),
        ),
      };
    },
  };
}
