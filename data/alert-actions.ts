'use server';

/**
 * A visitor setting, confirming or stopping an alert. A server action takes input from anyone:
 * the WhatsApp number comes from the signed session, an email address is proved by the link sent
 * to it, and the alert's id (the secret in that link) never goes back to the browser.
 */
import { headers } from 'next/headers';
import { alertChannels } from '@/lib/alerts/config';
import { ALERT_CONSENT_VERSION, isLanguage } from '@/lib/config/consent';
import { callerKey, createRateLimiter } from '@/lib/security/rate-limit';
import { createAlertDeps } from './alerts';
import { confirmAlert, createWhatsAppAlert, requestEmailAlert } from './alerts/service';
import { getSession } from './index';
import type { VerificationToken } from './types';

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
const byContact = createRateLimiter(3, 24 * 60 * 60_000);
const byCaller = createRateLimiter(10, 10 * 60_000);

export interface AlertInput {
  /** The /listings query string to be told about. */
  query: string;
  language: string;
  consentVersion: string;
  pageUrl: string;
}

/** Why it could not be set, as a line the form can show; null when it was. */
export type AlertProblem = string | null;

const BUSY = 'Too many tries. Please wait a while and try again.';
const STALE = 'Please reload the page and try again.';

async function request(input: AlertInput) {
  if (input.consentVersion !== ALERT_CONSENT_VERSION || !isLanguage(input.language)) return null;
  const sent = await headers();
  const caller = callerKey(sent);
  if (caller && !byCaller.allow(caller)) throw new Error(BUSY);
  return {
    query: String(input.query).slice(0, 1000),
    language: input.language,
    consentTextVersion: ALERT_CONSENT_VERSION,
    pageUrl: String(input.pageUrl).slice(0, 500),
    userAgent: sent.get('user-agent')?.slice(0, 300) ?? null,
  };
}

export async function whatsAppAlertAction(
  token: VerificationToken,
  input: AlertInput,
): Promise<AlertProblem> {
  const deps = createAlertDeps();
  const session = getSession(token);
  if (!alertChannels().whatsapp || !session || (deps.requireProof && !session.verified)) {
    return STALE;
  }
  try {
    const wanted = await request(input);
    if (!wanted) return STALE;
    if (!byContact.allow(session.phoneE164)) return BUSY;
    await createWhatsAppAlert(deps, {
      ...wanted,
      phoneE164: session.phoneE164,
      verified: session.verified,
    });
    return null;
  } catch (cause) {
    if (cause instanceof Error && cause.message === BUSY) return BUSY;
    // Not logged: the values around an alert are personal.
    console.error('alert could not be saved');
    return 'Something went wrong. Please try again, or call us.';
  }
}

export async function emailAlertAction(email: string, input: AlertInput): Promise<AlertProblem> {
  const address = String(email).trim().toLowerCase().slice(0, 200);
  if (!alertChannels().email) return STALE;
  if (!EMAIL.test(address)) return 'Enter a valid email address';
  try {
    const wanted = await request(input);
    if (!wanted) return STALE;
    // The same answer whether or not the address already has an alert.
    if (!byContact.allow(address)) return BUSY;
    await requestEmailAlert(createAlertDeps(), { ...wanted, email: address });
    return null;
  } catch (cause) {
    if (cause instanceof Error && cause.message === BUSY) return BUSY;
    console.error('alert could not be saved');
    return 'Something went wrong. Please try again, or call us.';
  }
}

export async function confirmAlertAction(id: string): Promise<boolean> {
  return ID.test(id) && alertChannels().email ? confirmAlert(createAlertDeps(), id) : false;
}

export async function stopAlertAction(id: string): Promise<boolean> {
  if (!ID.test(id) || !process.env.DATABASE_URL) return false;
  return createAlertDeps().store.stop(id);
}
