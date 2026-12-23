import { describe, expect, it } from 'vitest';
import { readSession, sendsRealCodes, sessionSecret, signSession } from './session';

const secret = 'a-test-secret-of-at-least-32-characters';
const session = { phoneE164: '+919876543210', expiresAtMs: 2_000_000_000_000, verified: false };
const token = signSession(session, secret);

describe('signed session', () => {
  it('reads back what was signed', () => {
    expect(readSession(token, secret, 0)).toEqual(session);
  });

  it('refuses a changed, foreign, expired or made-up token', () => {
    const forged = { ...token, value: token.value.replace('.0.', '.1.') };
    expect(readSession(forged, secret, 0)).toBeNull();
    expect(readSession(token, `${secret}x`, 0)).toBeNull();
    expect(readSession({ ...token, phoneE164: '+919000000000' }, secret, 0)).toBeNull();
    expect(readSession(token, secret, session.expiresAtMs)).toBeNull();
    expect(
      readSession({ ...token, value: 'mock.+919876543210.9999999999999' }, secret, 0),
    ).toBeNull();
  });

  it('will not sign real sessions without a secret', () => {
    expect(sendsRealCodes({ NODE_ENV: 'test', SMS_PROVIDER: 'console' })).toBe(false);
    expect(() => sessionSecret({ NODE_ENV: 'test', SMS_PROVIDER: 'whatsapp' })).toThrow();
    expect(sessionSecret({ NODE_ENV: 'test' })).toBeTruthy();
  });
});
