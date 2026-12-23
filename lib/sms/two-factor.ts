import { log, maskPhone } from '@/lib/ops/log';
import { SmsProviderError, type SmsProvider } from './provider';

/**
 * 2Factor (2factor.in) adapter. It uses their "manual OTP" send, where we generate the
 * code (Better Auth checks it) and they deliver it:
 *
 *   GET https://2factor.in/API/V1/<api key>/SMS/<number>/<code>[/<template name>]
 *   -> {"Status":"Success","Details":"<session id>"} or {"Status":"Error","Details":"..."}
 *
 * The api key is part of the URL path, so the URL is never logged and never placed in an
 * error: any failure is reported as an `SmsProviderError` with a code only. The provider's
 * `Details` text can echo the number, so it is not logged either.
 *
 * With no template name 2Factor sends its own default OTP text. A template name selects a
 * template created in their panel from our DLT-registered text
 * (`docs/deployment/sms-dlt-preparation.md`).
 */

const BASE_URL = 'https://2factor.in/API/V1';
const REQUEST_TIMEOUT_MS = 8000;

export interface TwoFactorConfig {
  apiKey: string;
  /** A template name from the 2Factor panel; empty uses their default OTP text. */
  templateName?: string;
  /** For tests. */
  fetchImpl?: typeof fetch;
  baseUrl?: string;
}

export const createTwoFactorProvider = ({
  apiKey,
  templateName,
  fetchImpl = fetch,
  baseUrl = BASE_URL,
}: TwoFactorConfig): SmsProvider => ({
  async sendOtp({ to, code }) {
    // 2Factor takes the number with its country code and no plus sign.
    const number = to.replace(/\D/g, '');
    const path = [
      baseUrl,
      encodeURIComponent(apiKey),
      'SMS',
      number,
      encodeURIComponent(code),
      ...(templateName ? [encodeURIComponent(templateName)] : []),
    ].join('/');

    let response: Response;
    try {
      response = await fetchImpl(path, {
        method: 'GET',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        cache: 'no-store',
      });
    } catch {
      // Never forward the underlying error: it can carry the URL, and so the key.
      log('error', 'sms_send_failed', {
        provider: '2factor',
        phone: maskPhone(to),
        reason: 'network',
      });
      throw new SmsProviderError('provider_error', 'The SMS provider could not be reached');
    }

    let status: string | undefined;
    try {
      const body = (await response.json()) as { Status?: unknown };
      status = typeof body.Status === 'string' ? body.Status : undefined;
    } catch {
      status = undefined;
    }

    if (!response.ok || status !== 'Success') {
      log('error', 'sms_send_failed', {
        provider: '2factor',
        phone: maskPhone(to),
        http: response.status,
        providerStatus: status ?? 'unreadable',
      });
      throw new SmsProviderError('provider_error', 'The SMS provider did not accept the message');
    }
  },
});
