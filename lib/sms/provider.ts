/**
 * The one interface the application uses to send a buyer's one-time code, so the
 * SMS provider (not chosen yet, see `DECISIONS.md` 2026-10-01 and
 * `docs/deployment/sms-dlt-preparation.md`) can be added as one adapter without
 * touching sign-in. Mirrors the storage, OCR and email adapters.
 *
 * Rules every adapter keeps: it receives the phone number and the code and nothing
 * else; it never logs either (use `maskPhone` from `@/lib/ops/log` if a line is
 * needed); and a provider failure surfaces as `SmsProviderError` with a code, never
 * the provider's response body, which can echo the number.
 */

export type SmsFailureCode = 'not_configured' | 'configuration_error' | 'provider_error';

export class SmsProviderError extends Error {
  constructor(
    public readonly code: SmsFailureCode,
    message: string,
  ) {
    super(message);
    this.name = 'SmsProviderError';
  }
}

export interface SmsProvider {
  /** Sends the sign-in code to an E.164 number (`+<country code><number>`). */
  sendOtp(input: { to: string; code: string }): Promise<void>;
}
