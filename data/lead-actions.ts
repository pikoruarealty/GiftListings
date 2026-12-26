'use server';

/**
 * Stores what a visitor sent. A server action takes input from anyone, so everything is checked
 * here and the project's name and unit come from the catalogue, not from the request.
 */
import { headers } from 'next/headers';
import { after } from 'next/server';
import { checkEnquiry, checkSiteVisit, type KnownProject } from '@/lib/lead-input';
import { callerKey, createRateLimiter } from '@/lib/security/rate-limit';
import { sendWaitingToCrm } from './crm';
import { getLeadStore, getProjectRepository, getSession } from './index';
import type { EnquiryInput, EnquiryRecord, SiteVisitInput, VerificationToken } from './types';

const PER_WINDOW = 20;
const WINDOW_MS = 10 * 60_000;
const byPhone = createRateLimiter(PER_WINDOW, WINDOW_MS);
const byCaller = createRateLimiter(PER_WINDOW * 3, WINDOW_MS);

async function guard(input: EnquiryInput | SiteVisitInput) {
  const session = getSession(input.token);
  if (!session) throw new Error('Not verified.');
  const request = await headers();
  const caller = callerKey(request);
  if (!byPhone.allow(session.phoneE164) || (caller && !byCaller.allow(caller))) {
    throw new Error('Too many requests.');
  }
  return {
    userAgent: request.get('user-agent')?.slice(0, 300) ?? null,
    verified: session.verified,
  };
}

async function knownProject(slug: unknown): Promise<KnownProject | null> {
  // In English whatever the page's language: this name is stored with the lead.
  return typeof slug === 'string' ? getProjectRepository({ english: true }).getBySlug(slug) : null;
}

export async function storeEnquiryAction(input: EnquiryInput) {
  const store = getLeadStore();
  if (!store) return null;
  const context = await guard(input);
  const saved = await store.saveEnquiry(
    checkEnquiry(input, await knownProject(input.projectSlug)),
    context,
  );
  // After the visitor has their answer: the CRM being slow or down is not theirs to wait for.
  after(sendWaitingToCrm);
  return saved;
}

export async function storeSiteVisitAction(input: SiteVisitInput) {
  const store = getLeadStore();
  if (!store) return null;
  const context = await guard(input);
  const checked = checkSiteVisit(input, await knownProject(input.projectSlug), new Date());
  const saved = await store.saveSiteVisit(checked, context);
  after(sendWaitingToCrm);
  return saved;
}

/**
 * "My enquiries" from the database, only for a number a real code has proved. Null otherwise,
 * and the visitor sees the list kept on their own device.
 */
export async function listEnquiriesAction(
  token: VerificationToken,
): Promise<EnquiryRecord[] | null> {
  const store = getLeadStore();
  const session = getSession(token);
  return store && session?.verified ? store.listByPhone(session.phoneE164) : null;
}
