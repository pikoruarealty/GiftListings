'use server';

/**
 * A visitor following a project, confirming it or stopping. A server action takes input from
 * anyone: the WhatsApp number comes from the signed session, an email address is proved by the
 * link sent to it, and the follow's id (the secret in that link) never goes back to the browser.
 */
import { headers } from 'next/headers';
import { FOLLOW_CONSENT_VERSION, isLanguage } from '@/lib/config/consent';
import { callerKey, createRateLimiter } from '@/lib/security/rate-limit';
import { followChannels } from '@/lib/updates/config';
import { createDbFollowStore } from './db/follows';
import { createFollowDeps } from './follows';
import { createWhatsAppFollow, requestEmailFollow } from './follows/service';
import { getProjectRepository, getSession } from './index';
import type { FollowTopic, VerificationToken } from './types';

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
const TOPICS: FollowTopic[] = ['construction', 'price', 'rent'];
const byContact = createRateLimiter(10, 24 * 60 * 60_000);
const byCaller = createRateLimiter(10, 10 * 60_000);

export interface FollowInput {
  slug: string;
  topics: FollowTopic[];
  language: string;
  consentVersion: string;
  pageUrl: string;
}

/** Why it could not be set, as a line the form can show; null when it was. */
export type FollowProblem = string | null;

const BUSY = 'Too many tries. Please wait a while and try again.';
const STALE = 'Please reload the page and try again.';
const FAILED = 'Something went wrong. Please try again, or call us.';

async function request(input: FollowInput) {
  if (input.consentVersion !== FOLLOW_CONSENT_VERSION || !isLanguage(input.language)) return null;
  const topics = TOPICS.filter((topic) => input.topics?.includes(topic));
  if (!topics.length) return null;
  // Only a published project has a page, and only that can be followed.
  const project = await getProjectRepository({ english: true }).getBySlug(String(input.slug));
  if (!project) return null;
  const sent = await headers();
  const caller = callerKey(sent);
  if (caller && !byCaller.allow(caller)) throw new Error(BUSY);
  return {
    projectId: project.id,
    project: project.name,
    topics,
    language: input.language,
    consentTextVersion: FOLLOW_CONSENT_VERSION,
    pageUrl: String(input.pageUrl).slice(0, 500),
    userAgent: sent.get('user-agent')?.slice(0, 300) ?? null,
  };
}

const problemFrom = (cause: unknown) => {
  if (cause instanceof Error && cause.message === BUSY) return BUSY;
  // Not logged: the values around a follow are personal.
  console.error('follow could not be saved');
  return FAILED;
};

export async function whatsAppFollowAction(
  token: VerificationToken,
  input: FollowInput,
): Promise<FollowProblem> {
  const session = getSession(token);
  if (!followChannels().whatsapp || !session) return STALE;
  const deps = createFollowDeps();
  if (deps.requireProof && !session.verified) return STALE;
  try {
    const wanted = await request(input);
    if (!wanted) return STALE;
    if (!byContact.allow(session.phoneE164)) return BUSY;
    await createWhatsAppFollow(deps, {
      ...wanted,
      phoneE164: session.phoneE164,
      verified: session.verified,
    });
    return null;
  } catch (cause) {
    return problemFrom(cause);
  }
}

export async function emailFollowAction(email: string, input: FollowInput): Promise<FollowProblem> {
  const address = String(email).trim().toLowerCase().slice(0, 200);
  if (!followChannels().email) return STALE;
  if (!EMAIL.test(address)) return 'Enter a valid email address';
  try {
    const wanted = await request(input);
    if (!wanted) return STALE;
    // The same answer whether or not the address already follows it.
    if (!byContact.allow(address)) return BUSY;
    await requestEmailFollow(createFollowDeps(), { ...wanted, email: address });
    return null;
  } catch (cause) {
    return problemFrom(cause);
  }
}

export async function confirmFollowAction(id: string): Promise<boolean> {
  return ID.test(id) && followChannels().email ? createDbFollowStore().confirm(id) : false;
}

export async function stopFollowAction(id: string): Promise<boolean> {
  if (!ID.test(id) || !process.env.DATABASE_URL) return false;
  return createDbFollowStore().stop(id);
}
