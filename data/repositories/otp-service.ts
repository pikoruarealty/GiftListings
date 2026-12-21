import type { OtpChallenge, OtpPurpose, VerifyOtpResult } from '../types';

/**
 * One-time passcode. Client-callable. Real implementation: WhatsApp/SMS provider,
 * hashed code, attempt and rate limits. The mock never sends anything.
 */
export interface OtpService {
  requestOtp(input: { phoneE164: string; purpose: OtpPurpose }): Promise<OtpChallenge>;
  verifyOtp(input: { challengeId: string; code: string }): Promise<VerifyOtpResult>;
}
