/**
 * Whether following a project can be offered. Like alerts, each way of sending needs its keys on
 * the live site, and development prints what it would send.
 */
import { emailAccount, type AlertChannels } from '@/lib/alerts/config';
import { isLanguage, type Language } from '@/lib/config/consent';
import { sendsRealCodes } from '@/lib/session';
import type { WhatsAppAccount } from '@/lib/sms/whatsapp';

export interface FollowTemplates {
  /** Confirms a follow: the project's name. */
  set: string;
  /** An update: project, what is new, the date. */
  update: string;
  /** The same, approved with a picture header; without it photos are not sent on WhatsApp. */
  photo: string | null;
}

export interface WhatsAppFollows extends WhatsAppAccount {
  templates: FollowTemplates;
  languages: Language[];
}

export function whatsAppFollows(env: NodeJS.ProcessEnv = process.env): WhatsAppFollows | null {
  const {
    WHATSAPP_ACCESS_TOKEN: accessToken,
    WHATSAPP_PHONE_NUMBER_ID: phoneNumberId,
    WHATSAPP_FOLLOW_SET_TEMPLATE: set,
    WHATSAPP_UPDATE_TEMPLATE: update,
    WHATSAPP_UPDATE_PHOTO_TEMPLATE: photo,
  } = env;
  if (!accessToken || !phoneNumberId || !set || !update) return null;
  return {
    accessToken,
    phoneNumberId,
    apiVersion: env.WHATSAPP_API_VERSION || undefined,
    templates: { set, update, photo: photo || null },
    languages: (env.WHATSAPP_ALERT_LANGUAGES || 'en')
      .split(',')
      .map((l) => l.trim())
      .filter(isLanguage),
  };
}

export function followChannels(env: NodeJS.ProcessEnv = process.env): AlertChannels {
  if (!env.DATABASE_URL) return { whatsapp: false, email: false };
  if (env.NODE_ENV !== 'production') return { whatsapp: true, email: true };
  return {
    whatsapp: !!whatsAppFollows(env) && sendsRealCodes(env),
    email: !!emailAccount(env),
  };
}
