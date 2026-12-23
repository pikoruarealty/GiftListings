import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendBuyerOtp } from './index';
import { createTwoFactorProvider } from './two-factor';

const KEY = 'test-api-key-0000000000000000000000';
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

afterEach(() => vi.restoreAllMocks());

describe('2Factor adapter', () => {
  it('sends the code to the number without a plus sign, and succeeds on Status Success', async () => {
    const fetchImpl = vi.fn(async () => json({ Status: 'Success', Details: 'session-1' }));
    await createTwoFactorProvider({
      apiKey: KEY,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    }).sendOtp({ to: '+919876543210', code: '482915' });
    expect(fetchImpl).toHaveBeenCalledOnce();
    const [url] = fetchImpl.mock.calls[0] as unknown as [string];
    expect(url).toBe(`https://2factor.in/API/V1/${KEY}/SMS/919876543210/482915`);
  });

  it('adds the template name when one is configured', async () => {
    const fetchImpl = vi.fn(async () => json({ Status: 'Success', Details: 's' }));
    await createTwoFactorProvider({
      apiKey: KEY,
      templateName: 'PropCompare OTP',
      fetchImpl: fetchImpl as unknown as typeof fetch,
    }).sendOtp({ to: '+919876543210', code: '482915' });
    const [url] = fetchImpl.mock.calls[0] as unknown as [string];
    expect(url.endsWith('/SMS/919876543210/482915/PropCompare%20OTP')).toBe(true);
  });

  it('fails on a provider error, an HTTP error, an unreadable reply and a network error', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const make = (fetchImpl: unknown) =>
      createTwoFactorProvider({
        apiKey: KEY,
        fetchImpl: fetchImpl as typeof fetch,
      });
    const send = (p: ReturnType<typeof make>) => p.sendOtp({ to: '+919876543210', code: '482915' });
    await expect(
      send(make(async () => json({ Status: 'Error', Details: 'Invalid API' }))),
    ).rejects.toMatchObject({ code: 'provider_error' });
    await expect(send(make(async () => json({ Status: 'Success' }, 500)))).rejects.toMatchObject({
      code: 'provider_error',
    });
    await expect(
      send(make(async () => new Response('<html>oops</html>', { status: 200 }))),
    ).rejects.toMatchObject({ code: 'provider_error' });
    await expect(
      send(
        make(async () => {
          throw new Error(
            `fetch failed for https://2factor.in/API/V1/${KEY}/SMS/919876543210/482915`,
          );
        }),
      ),
    ).rejects.toMatchObject({ code: 'provider_error' });
  });

  it('never puts the key, the number or the code in a log line or an error', async () => {
    const out = vi.spyOn(console, 'log').mockImplementation(() => {});
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const failing = createTwoFactorProvider({
      apiKey: KEY,
      fetchImpl: (async () => {
        throw new Error(`boom ${KEY} 919876543210 482915`);
      }) as unknown as typeof fetch,
    });
    const caught = await failing
      .sendOtp({ to: '+919876543210', code: '482915' })
      .catch((e: Error) => e);
    const replied = createTwoFactorProvider({
      apiKey: KEY,
      fetchImpl: (async () =>
        json({
          Status: 'Error',
          Details: '919876543210 482915',
        })) as unknown as typeof fetch,
    });
    const caught2 = await replied
      .sendOtp({ to: '+919876543210', code: '482915' })
      .catch((e: Error) => e);
    const printed = JSON.stringify([
      ...out.mock.calls,
      ...err.mock.calls,
      String(caught),
      String(caught2),
    ]);
    for (const secret of [KEY, '9876543210', '482915']) {
      expect(printed).not.toContain(secret);
    }
  });
});

describe('choosing 2Factor by configuration', () => {
  it('refuses 2factor with no key, so sign-in fails closed', async () => {
    await expect(
      sendBuyerOtp('+919876543210', '123456', {
        NODE_ENV: 'production',
        SMS_PROVIDER: '2factor',
      } as NodeJS.ProcessEnv),
    ).rejects.toMatchObject({ code: 'configuration_error' });
  });

  it('sends through 2Factor in production when configured', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(json({ Status: 'Success', Details: 's' }));
    await sendBuyerOtp('+919876543210', '123456', {
      NODE_ENV: 'production',
      SMS_PROVIDER: '2factor',
      TWO_FACTOR_API_KEY: KEY,
    } as NodeJS.ProcessEnv);
    expect(fetchSpy).toHaveBeenCalledOnce();
  });
});
