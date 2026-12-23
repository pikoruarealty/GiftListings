import type { OtpChallenge, OtpPurpose, VerificationToken, VerifyOtpResult } from '../types';

/**
 * One-time passcode. Client-callable, checked on the server: hashed codes, attempt and send
 * limits, a signed session. Without a provider it is in test mode and sends nothing.
 */
export interface OtpService {
  requestOtp(input: { phoneE164: string; purpose: OtpPurpose }): Promise<OtpChallenge>;
  verifyOtp(input: { challengeId: string; code: string }): Promise<VerifyOtpResult>;
  /** Whether a session remembered on the device is still accepted. */
  checkSession(token: VerificationToken): Promise<boolean>;
}
