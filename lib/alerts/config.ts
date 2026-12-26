/**
 * Which ways of sending alerts are switched on. On the live site each needs its keys (and, for
 * WhatsApp, the approved template names and real codes to prove numbers); until then the option
 * is not shown. In development both work and only print what they would send.
 */
import type { EmailAccount } from '@/lib/email/brevo';
import type { WhatsAppAccount } from '@/lib/sms/whatsapp';
import { sendsRealCodes } from '@/lib/session';
import { isLanguage, type Language } from '@/lib/config/consent';
import { SITE } from '@/lib/config/site';

export interface WhatsAppAlerts extends WhatsAppAccount {
  templates: { set: string; match: string; matches: string };
  /** Languages the templates are approved in; anyone else is written to in English. */
  languages: Language[];
}

export function whatsAppAlerts(env: NodeJS.ProcessEnv = process.env): WhatsAppAlerts | null {
  const {
    WHATSAPP_ACCESS_TOKEN: accessToken,
    WHATSAPP_PHONE_NUMBER_ID: phoneNumberId,
    WHATSAPP_ALERT_SET_TEMPLATE: set,
    WHATSAPP_ALERT_MATCH_TEMPLATE: match,
    WHATSAPP_ALERT_MATCHES_TEMPLATE: matches,
  } = env;
  if (!accessToken || !phoneNumberId || !set || !match || !matches) return null;
  const languages = (env.WHATSAPP_ALERT_LANGUAGES || 'en')
    .split(',')
    .map((l) => l.trim())
    .filter(isLanguage);
  return {
    accessToken,
    phoneNumberId,
    apiVersion: env.WHATSAPP_API_VERSION || undefined,
    templates: { set, match, matches },
    languages,
  };
}

export function emailAccount(env: NodeJS.ProcessEnv = process.env): EmailAccount | null {
  return env.BREVO_API_KEY && env.ALERT_EMAIL_FROM
    ? { apiKey: env.BREVO_API_KEY, from: env.ALERT_EMAIL_FROM, fromName: SITE.name }
    : null;
}

export interface AlertChannels {
  whatsapp: boolean;
  email: boolean;
}

export function alertChannels(env: NodeJS.ProcessEnv = process.env): AlertChannels {
  // Without a database there is nowhere to keep an alert.
  if (!env.DATABASE_URL) return { whatsapp: false, email: false };
  if (env.NODE_ENV !== 'production') return { whatsapp: true, email: true };
  return {
    whatsapp: !!whatsAppAlerts(env) && sendsRealCodes(env),
    email: !!emailAccount(env),
  };
}
