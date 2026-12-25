import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendBuyerOtp } from './index';
import { OTP_DLT_TEMPLATE, renderOtpMessage } from './templates';

afterEach(() => vi.restoreAllMocks());

describe("sending a buyer's one-time code", () => {
  it('prints the code in development when nothing is configured', async () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    await sendBuyerOtp('+919876543210', '123456', {
      NODE_ENV: 'development',
    } as NodeJS.ProcessEnv);
    expect(spy).toHaveBeenCalledWith(expect.stringContaining('123456'));
  });

  it('fails closed in production with no provider, and logs neither code nor number', async () => {
    const out = vi.spyOn(console, 'log').mockImplementation(() => {});
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(
      sendBuyerOtp('+919876543210', '123456', {
        NODE_ENV: 'production',
      } as NodeJS.ProcessEnv),
    ).rejects.toMatchObject({ code: 'not_configured' });
    const printed = JSON.stringify([...out.mock.calls, ...err.mock.calls]);
    expect(printed).not.toContain('123456');
    expect(printed).not.toContain('9876543210');
  });

  it('refuses the console provider in production', async () => {
    await expect(
      sendBuyerOtp('+919876543210', '123456', {
        NODE_ENV: 'production',
        SMS_PROVIDER: 'console',
      } as NodeJS.ProcessEnv),
    ).rejects.toMatchObject({ code: 'configuration_error' });
  });
});

describe('the DLT message text', () => {
  it('fills the registered template and nothing else', () => {
    expect(renderOtpMessage('482915')).toBe(
      '482915 is your GiftCityDekho verification code. It is valid for 5 minutes. Do not share it with anyone.',
    );
    expect(OTP_DLT_TEMPLATE.match(/\{#var#\}/g)).toHaveLength(2);
  });
});
