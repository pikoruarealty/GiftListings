import { createHmac } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getSmsProvider } from './index';
import { SmsProviderError } from './provider';
import { createWhatsAppProvider } from './whatsapp';
import {
  failedDeliveries,
  signatureIsValid,
  stopRequests,
  verifySubscription,
} from './whatsapp-webhook';

const TOKEN = 'EAAtest-token-0000000000';
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

afterEach(() => vi.restoreAllMocks());

describe('WhatsApp adapter (owner, 2026-11-01)', () => {
  it('sends the authentication template with the code in its body and its copy-code button', async () => {
    const fetchImpl = vi.fn(async () => json({ messages: [{ id: 'wamid.1' }] }));
    await createWhatsAppProvider({
      accessToken: TOKEN,
      phoneNumberId: '1234567890',
      templateName: 'propcompare_otp',
      fetchImpl: fetchImpl as unknown as typeof fetch,
    }).sendOtp({ to: '+919876543210', code: '482915' });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://graph.facebook.com/v23.0/1234567890/messages');
    expect(new Headers(init.headers).get('Authorization')).toBe(`Bearer ${TOKEN}`);
    const body = JSON.parse(String(init.body));
    expect(body).toMatchObject({
      messaging_product: 'whatsapp',
      to: '919876543210',
      type: 'template',
      template: { name: 'propcompare_otp', language: { code: 'en' } },
    });
    expect(body.template.components).toEqual([
      { type: 'body', parameters: [{ type: 'text', text: '482915' }] },
      {
        type: 'button',
        sub_type: 'url',
        index: '0',
        parameters: [{ type: 'text', text: '482915' }],
      },
    ]);
  });

  it("fails with a code only, never Meta's text or the token", async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const fetchImpl = vi.fn(async () =>
      json({ error: { code: 132001, message: 'Template +919876543210 missing' } }, 400),
    );
    const sending = createWhatsAppProvider({
      accessToken: TOKEN,
      phoneNumberId: '1',
      templateName: 't',
      fetchImpl: fetchImpl as unknown as typeof fetch,
    }).sendOtp({ to: '+919876543210', code: '482915' });
    await expect(sending).rejects.toBeInstanceOf(SmsProviderError);
    const logged = error.mock.calls.flat().join(' ');
    expect(logged).toContain('132001');
    expect(logged).not.toContain(TOKEN);
    expect(logged).not.toContain('9876543210');
    expect(logged).not.toContain('482915');
  });

  it('needs its token, number id and template to be configured', () => {
    expect(() =>
      getSmsProvider({
        SMS_PROVIDER: 'whatsapp',
      } as unknown as NodeJS.ProcessEnv),
    ).toThrow(/WHATSAPP_ACCESS_TOKEN/);
  });

  it("falls back to 2Factor's SMS when Meta refuses and 2Factor is configured", async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const calls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        calls.push(String(url));
        return String(url).includes('graph.facebook.com')
          ? json({ error: { code: 131000 } }, 500)
          : json({ Status: 'Success', Details: 's' });
      }),
    );
    const provider = getSmsProvider({
      SMS_PROVIDER: 'whatsapp',
      WHATSAPP_ACCESS_TOKEN: TOKEN,
      WHATSAPP_PHONE_NUMBER_ID: '1',
      WHATSAPP_TEMPLATE_NAME: 't',
      TWO_FACTOR_API_KEY: 'k',
    } as unknown as NodeJS.ProcessEnv);
    await provider!.sendOtp({ to: '+919876543210', code: '482915' });
    expect(calls).toHaveLength(2);
    expect(calls[1]).toContain('2factor.in');
    vi.unstubAllGlobals();
  });
});

describe('WhatsApp webhook', () => {
  it("answers Meta's subscription check only for our verify token", () => {
    const params = (token: string) =>
      new URLSearchParams({
        'hub.mode': 'subscribe',
        'hub.verify_token': token,
        'hub.challenge': '1158201444',
      });
    expect(verifySubscription(params('ours'), 'ours')).toBe('1158201444');
    expect(verifySubscription(params('theirs'), 'ours')).toBeNull();
    expect(verifySubscription(params('ours'), undefined)).toBeNull();
  });

  it('accepts only a report signed with the app secret', () => {
    const raw = '{"entry":[]}';
    const signature = `sha256=${createHmac('sha256', 'secret').update(raw).digest('hex')}`;
    expect(signatureIsValid(raw, signature, 'secret')).toBe(true);
    expect(signatureIsValid(raw, signature, 'other')).toBe(false);
    expect(signatureIsValid(raw, null, 'secret')).toBe(false);
    expect(signatureIsValid(`${raw} `, signature, 'secret')).toBe(false);
  });

  it('reads only the failed deliveries out of a report', () => {
    expect(
      failedDeliveries({
        entry: [
          {
            changes: [
              {
                value: {
                  statuses: [
                    { status: 'delivered', recipient_id: '919800000001' },
                    {
                      status: 'failed',
                      recipient_id: '919800000002',
                      errors: [{ code: 131026 }],
                    },
                  ],
                },
              },
            ],
          },
        ],
      }),
    ).toEqual([{ recipient: '919800000002', codes: [131026] }]);
  });
});

describe('"STOP" to an alert', () => {
  const report = (messages: unknown[]) => ({ entry: [{ changes: [{ value: { messages } }] }] });

  it('reads the typed word and the button, in each language', () => {
    expect(
      stopRequests(
        report([
          { from: '919876543210', type: 'text', text: { body: ' Stop. ' } },
          { from: '919000000001', type: 'button', button: { text: 'Stop alerts' } },
          { from: '919000000002', type: 'button', button: { text: 'અલર્ટ બંધ કરો' } },
          { from: '919876543210', type: 'text', text: { body: 'stop' } },
        ]),
      ),
    ).toEqual(['+919876543210', '+919000000001', '+919000000002']);
  });

  it('ignores anything else', () => {
    expect(
      stopRequests(report([{ from: '919876543210', text: { body: 'please do not stop' } }])),
    ).toEqual([]);
    expect(stopRequests({ entry: 'x' })).toEqual([]);
  });
});
