import { log, maskPhone } from '@/lib/ops/log';
import { SmsProviderError, type SmsProvider } from './provider';
import { createTwoFactorProvider } from './two-factor';
import { createWhatsAppProvider } from './whatsapp';

/**
 * The configured SMS provider, or `null` when none is. `SMS_PROVIDER` names it:
 * `whatsapp` (Meta's Cloud API, 2026-11-01, falling back to 2Factor's SMS when
 * that is configured too), `2factor` (SMS, chosen 2026-10-02) or `console`
 * (development only). Another provider is one adapter file and one case here.
 */
export const getSmsProvider = (env: NodeJS.ProcessEnv = process.env): SmsProvider | null => {
  switch (env.SMS_PROVIDER) {
    case 'console':
      if (env.NODE_ENV === 'production') {
        throw new SmsProviderError(
          'configuration_error',
          'SMS_PROVIDER=console is not allowed in production',
        );
      }
      return {
        async sendOtp({ to, code }) {
          // Development only: the one place a code is ever printed.
          console.log(`[dev] OTP for ${to}: ${code}`);
        },
      };
    case 'whatsapp': {
      if (
        !env.WHATSAPP_ACCESS_TOKEN ||
        !env.WHATSAPP_PHONE_NUMBER_ID ||
        !env.WHATSAPP_TEMPLATE_NAME
      ) {
        throw new SmsProviderError(
          'configuration_error',
          'SMS_PROVIDER=whatsapp needs WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_TEMPLATE_NAME',
        );
      }
      const whatsapp = createWhatsAppProvider({
        accessToken: env.WHATSAPP_ACCESS_TOKEN,
        phoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID,
        templateName: env.WHATSAPP_TEMPLATE_NAME,
        language: env.WHATSAPP_TEMPLATE_LANGUAGE || undefined,
        apiVersion: env.WHATSAPP_API_VERSION || undefined,
      });
      // SMS through 2Factor when it is configured and Meta refuses a send, so
      // a WhatsApp outage does not stop sign-in.
      const sms = env.TWO_FACTOR_API_KEY
        ? createTwoFactorProvider({
            apiKey: env.TWO_FACTOR_API_KEY,
            templateName: env.TWO_FACTOR_TEMPLATE_NAME || undefined,
          })
        : null;
      return {
        async sendOtp(input) {
          try {
            await whatsapp.sendOtp(input);
          } catch (cause) {
            if (!sms) throw cause;
            log('warn', 'sms_fallback', {
              from: 'whatsapp',
              to: '2factor',
              phone: maskPhone(input.to),
            });
            await sms.sendOtp(input);
          }
        },
      };
    }
    case '2factor':
      if (!env.TWO_FACTOR_API_KEY) {
        throw new SmsProviderError(
          'configuration_error',
          'SMS_PROVIDER=2factor needs TWO_FACTOR_API_KEY',
        );
      }
      return createTwoFactorProvider({
        apiKey: env.TWO_FACTOR_API_KEY,
        templateName: env.TWO_FACTOR_TEMPLATE_NAME || undefined,
      });
    default:
      return null;
  }
};

/**
 * Sends a buyer's sign-in code. In development with nothing configured the code is
 * printed, as before. In production with no provider it FAILS CLOSED: no code is
 * sent, none is logged, and sign-in reports an error rather than pretending.
 */
export const sendBuyerOtp = async (
  phoneNumber: string,
  code: string,
  env: NodeJS.ProcessEnv = process.env,
): Promise<void> => {
  const provider =
    getSmsProvider(env) ??
    (env.NODE_ENV !== 'production' ? getSmsProvider({ ...env, SMS_PROVIDER: 'console' }) : null);
  if (!provider) {
    log('error', 'sms_not_configured', { phone: maskPhone(phoneNumber) });
    throw new SmsProviderError('not_configured', 'No SMS provider is configured');
  }
  await provider.sendOtp({ to: phoneNumber, code });
};
