import { log, maskPhone } from '@/lib/ops/log';
import { SmsProviderError, type SmsProvider } from './provider';

/**
 * WhatsApp Cloud API (Meta) adapter for the sign-in code (owner, 2026-11-01:
 * Meta's business verification done). We generate the code (Better Auth checks
 * it) and Meta delivers it with an approved AUTHENTICATION template, whose body
 * takes the code and whose "copy code" button carries it too:
 *
 *   POST https://graph.facebook.com/<version>/<phone number id>/messages
 *   Authorization: Bearer <access token>
 *   -> {"messages":[{"id":"wamid..."}]} or {"error":{...}}
 *
 * The token is a header, never logged or put in an error. Meta's error text can
 * echo the number, so only its numeric code is logged, with the number masked.
 * A number that is not on WhatsApp is accepted here and fails later, which the
 * webhook (`/api/v1/webhooks/whatsapp`) records.
 */

const GRAPH_URL = 'https://graph.facebook.com';
const REQUEST_TIMEOUT_MS = 8000;

export interface WhatsAppAccount {
  accessToken: string;
  phoneNumberId: string;
  apiVersion?: string;
  /** For tests. */
  fetchImpl?: typeof fetch;
  baseUrl?: string;
}

export interface WhatsAppConfig extends WhatsAppAccount {
  /** The approved authentication template's name in WhatsApp Manager. */
  templateName: string;
  /** The template's language code as approved ("en", "en_US"). */
  language?: string;
}

/** An approved template filled in: its body's values, and the end of its link button. */
export interface WhatsAppTemplate {
  name: string;
  language: string;
  body: string[];
  /** The value appended to the first button's address (or the code on a copy-code button). */
  urlSuffix?: string;
  /** A JPEG or PNG at a public address, for a template approved with a picture header. */
  headerImageUrl?: string;
}

const text = (value: string) => ({ type: 'text', text: value });

async function post(
  {
    accessToken,
    phoneNumberId,
    apiVersion = 'v23.0',
    fetchImpl = fetch,
    baseUrl = GRAPH_URL,
  }: WhatsAppAccount,
  to: string,
  message: Record<string, unknown>,
): Promise<void> {
  // Meta takes the number with its country code and no plus sign.
  const number = to.replace(/\D/g, '');
  const body = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: number,
    ...message,
  };

  let response: Response;
  try {
    response = await fetchImpl(
      `${baseUrl}/${apiVersion}/${encodeURIComponent(phoneNumberId)}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        cache: 'no-store',
      },
    );
  } catch {
    log('error', 'sms_send_failed', {
      provider: 'whatsapp',
      phone: maskPhone(to),
      reason: 'network',
    });
    throw new SmsProviderError('provider_error', 'WhatsApp could not be reached');
  }

  let accepted = false;
  let errorCode: number | undefined;
  try {
    const reply = (await response.json()) as {
      messages?: unknown[];
      error?: { code?: unknown };
    };
    accepted = Array.isArray(reply.messages) && reply.messages.length > 0;
    errorCode = typeof reply.error?.code === 'number' ? reply.error.code : undefined;
  } catch {
    accepted = false;
  }

  if (!response.ok || !accepted) {
    log('error', 'sms_send_failed', {
      provider: 'whatsapp',
      phone: maskPhone(to),
      http: response.status,
      providerCode: errorCode ?? 'unreadable',
    });
    throw new SmsProviderError('provider_error', 'WhatsApp did not accept the message');
  }
}

export const sendTemplate = (
  account: WhatsAppAccount,
  to: string,
  { name, language, body, urlSuffix, headerImageUrl }: WhatsAppTemplate,
): Promise<void> =>
  post(account, to, {
    type: 'template',
    template: {
      name,
      language: { code: language },
      components: [
        ...(headerImageUrl
          ? [{ type: 'header', parameters: [{ type: 'image', image: { link: headerImageUrl } }] }]
          : []),
        { type: 'body', parameters: body.map(text) },
        ...(urlSuffix
          ? [{ type: 'button', sub_type: 'url', index: '0', parameters: [text(urlSuffix)] }]
          : []),
      ],
    },
  });

/** A free message: Meta allows it only within a day of the person writing to us. */
export const sendText = (account: WhatsAppAccount, to: string, body: string): Promise<void> =>
  post(account, to, { type: 'text', text: { body } });

export const createWhatsAppProvider = ({
  templateName,
  language = 'en',
  ...account
}: WhatsAppConfig): SmsProvider => ({
  async sendOtp({ to, code }) {
    await sendTemplate(account, to, {
      name: templateName,
      language,
      body: [code],
      urlSuffix: code,
    });
  },
});
