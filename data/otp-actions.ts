'use server';

/** Asks for and checks one-time codes. Input can be anything, so it is checked first. */
import { headers } from 'next/headers';
import { isValidMobileE164 } from '@/lib/phone';
import { callerKey, createRateLimiter } from '@/lib/security/rate-limit';
import { getOtpServer, getSession } from './index';
import type { OtpPurpose, VerificationToken } from './types';

const PURPOSES: OtpPurpose[] = ['enquiry', 'site_visit', 'whatsapp_updates', 'my_enquiries'];
const byCaller = createRateLimiter(30, 10 * 60_000);

async function limit() {
  const caller = callerKey(await headers());
  if (caller && !byCaller.allow(caller)) throw new Error('Too many requests.');
}

export async function requestOtpAction(input: { phoneE164: string; purpose: OtpPurpose }) {
  if (!isValidMobileE164(input.phoneE164) || !PURPOSES.includes(input.purpose)) {
    throw new Error('Invalid request.');
  }
  await limit();
  return getOtpServer().requestOtp({ phoneE164: input.phoneE164, purpose: input.purpose });
}

export async function verifyOtpAction(input: { challengeId: string; code: string }) {
  await limit();
  return getOtpServer().verifyOtp({
    challengeId: String(input.challengeId).slice(0, 64),
    code: String(input.code).slice(0, 12),
  });
}

/** Whether a remembered session still works, so a form can ask again instead of failing. */
export async function checkSessionAction(token: VerificationToken): Promise<boolean> {
  return !!getSession(token);
}
