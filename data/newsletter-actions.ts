'use server';

/**
 * A visitor asking for the newsletter, confirming or stopping it. A server action takes input
 * from anyone: an address is proved by the link sent to it, and the id (the secret in that link)
 * never goes back to the browser.
 */
import { headers } from 'next/headers';
import { alertChannels } from '@/lib/alerts/config';
import { isLanguage, NEWSLETTER_CONSENT_VERSION } from '@/lib/config/consent';
import { callerKey, createRateLimiter } from '@/lib/security/rate-limit';
import { createDbNewsletterStore } from './db/newsletter';
import { createNewsletterDeps } from './newsletter';
import { requestSubscription } from './newsletter/service';

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
const byContact = createRateLimiter(3, 24 * 60 * 60_000);
const byCaller = createRateLimiter(10, 10 * 60_000);

const BUSY = 'Too many tries. Please wait a while and try again.';
const STALE = 'Please reload the page and try again.';
const FAILED = 'Something went wrong. Please try again, or call us.';

export interface SubscribeInput {
  language: string;
  consentVersion: string;
  pageUrl: string;
}

/** Why it could not be asked for, as a line the form can show; null when it was. */
export async function subscribeAction(
  email: string,
  input: SubscribeInput,
): Promise<string | null> {
  const address = String(email).trim().toLowerCase().slice(0, 200);
  if (!EMAIL.test(address)) return 'Enter a valid email address';
  if (
    !alertChannels().email ||
    input.consentVersion !== NEWSLETTER_CONSENT_VERSION ||
    !isLanguage(input.language)
  ) {
    return STALE;
  }
  try {
    const sent = await headers();
    const caller = callerKey(sent);
    if ((caller && !byCaller.allow(caller)) || !byContact.allow(address)) return BUSY;
    // The same answer whether or not the address already has it.
    await requestSubscription(createNewsletterDeps(), {
      email: address,
      language: input.language,
      consentTextVersion: NEWSLETTER_CONSENT_VERSION,
      pageUrl: String(input.pageUrl).slice(0, 500),
      userAgent: sent.get('user-agent')?.slice(0, 300) ?? null,
    });
    return null;
  } catch {
    // Not logged: the values around a subscription are personal.
    console.error('subscription could not be saved');
    return FAILED;
  }
}

export async function confirmSubscriptionAction(id: string): Promise<boolean> {
  return ID.test(id) && alertChannels().email ? createDbNewsletterStore().confirm(id) : false;
}

export async function stopSubscriptionAction(id: string): Promise<boolean> {
  if (!ID.test(id) || !process.env.DATABASE_URL) return false;
  return createDbNewsletterStore().stop(id);
}
