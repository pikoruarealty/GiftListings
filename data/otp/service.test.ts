import { describe, expect, it } from 'vitest';
import { readSession } from '@/lib/session';
import { createMemoryChallengeStore, createOtpService, TEST_CODE } from './service';

const secret = 'a-test-secret-of-at-least-32-characters';
const phone = '+919876543210';
const service = (send: ((p: string, c: string) => Promise<void>) | null = null) =>
  createOtpService({ store: createMemoryChallengeStore(), send, secret: () => secret });
const ask = (s: ReturnType<typeof service>, phoneE164 = phone) =>
  s.requestOtp({ phoneE164, purpose: 'enquiry' });

describe('one-time codes', () => {
  it('rejects a wrong code, accepts the test code once, and proves nothing', async () => {
    const otp = service();
    const { challengeId } = await ask(otp);
    expect(await otp.verifyOtp({ challengeId, code: '000000' })).toEqual({
      ok: false,
      reason: 'wrong_code',
    });
    const ok = await otp.verifyOtp({ challengeId, code: TEST_CODE });
    expect(ok.ok && readSession(ok.token, secret)).toMatchObject({ verified: false });
    expect((await otp.verifyOtp({ challengeId, code: TEST_CODE })).ok).toBe(false);
  });

  it('locks a challenge after too many wrong attempts', async () => {
    const otp = service();
    const { challengeId } = await ask(otp);
    for (let i = 0; i < 5; i++) await otp.verifyOtp({ challengeId, code: '000000' });
    expect(await otp.verifyOtp({ challengeId, code: TEST_CODE })).toEqual({
      ok: false,
      reason: 'too_many_attempts',
    });
  });

  it('with a provider, sends a random code that proves the number, and limits sends', async () => {
    const sent: string[] = [];
    const otp = service(async (_, code) => void sent.push(code));
    const { challengeId } = await ask(otp);
    const ok = await otp.verifyOtp({ challengeId, code: sent[0]! });
    expect(ok.ok && readSession(ok.token, secret)).toMatchObject({ verified: true });
    await ask(otp);
    await ask(otp);
    await expect(ask(otp)).rejects.toThrow('Too many');
    await expect(ask(otp, '+919000000001')).resolves.toBeTruthy();
  });
});
