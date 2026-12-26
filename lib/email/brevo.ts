/**
 * Brevo's transactional email (POST /v3/smtp/email, `api-key` header). Its API takes no standard
 * headers such as List-Unsubscribe, so every message carries its own stop link.
 */
import { log } from '@/lib/ops/log';

const ENDPOINT = 'https://api.brevo.com/v3/smtp/email';
const TIMEOUT_MS = 8000;

export interface EmailAccount {
  apiKey: string;
  /** A sender address Brevo has verified. */
  from: string;
  fromName: string;
  endpoint?: string;
  fetchImpl?: typeof fetch;
}

export interface Email {
  subject: string;
  html: string;
  text: string;
}

export async function sendEmail(
  { apiKey, from, fromName, endpoint = ENDPOINT, fetchImpl = fetch }: EmailAccount,
  to: string,
  { subject, html, text }: Email,
): Promise<void> {
  let response: Response;
  try {
    response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'api-key': apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sender: { email: from, name: fromName },
        to: [{ email: to }],
        subject,
        htmlContent: html,
        textContent: text,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: 'no-store',
    });
  } catch {
    log('error', 'email_send_failed', { provider: 'brevo', reason: 'network' });
    throw new Error('The email service could not be reached');
  }
  if (!response.ok) {
    // The reply can repeat the address, so only the status is noted.
    log('error', 'email_send_failed', { provider: 'brevo', http: response.status });
    throw new Error('The email was not accepted');
  }
}
