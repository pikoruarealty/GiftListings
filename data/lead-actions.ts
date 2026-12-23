'use server';

/**
 * Stores what a visitor sent. A server action takes input from anyone, so everything is checked
 * here and the project's name and unit come from the catalogue, not from the request.
 * MOCK-DATA: the verification token is still the unsigned test token.
 */
import { headers } from 'next/headers';
import { checkEnquiry, checkSiteVisit, type KnownProject } from '@/lib/lead-input';
import { callerKey, createRateLimiter } from '@/lib/security/rate-limit';
import { getLeadStore, getProjectRepository } from './index';
import { isValidMockToken } from './mock/token';
import type { EnquiryInput, SiteVisitInput } from './types';

const PER_WINDOW = 20;
const WINDOW_MS = 10 * 60_000;
const byPhone = createRateLimiter(PER_WINDOW, WINDOW_MS);
const byCaller = createRateLimiter(PER_WINDOW * 3, WINDOW_MS);

async function guard(input: EnquiryInput | SiteVisitInput) {
  if (!isValidMockToken(input.token)) throw new Error('Not verified.');
  const request = await headers();
  const caller = callerKey(request);
  if (!byPhone.allow(input.token.phoneE164) || (caller && !byCaller.allow(caller))) {
    throw new Error('Too many requests.');
  }
  return { userAgent: request.get('user-agent')?.slice(0, 300) ?? null };
}

async function knownProject(slug: unknown): Promise<KnownProject | null> {
  return typeof slug === 'string' ? getProjectRepository().getBySlug(slug) : null;
}

export async function storeEnquiryAction(input: EnquiryInput) {
  const store = getLeadStore();
  if (!store) return null;
  const context = await guard(input);
  return store.saveEnquiry(checkEnquiry(input, await knownProject(input.projectSlug)), context);
}

export async function storeSiteVisitAction(input: SiteVisitInput) {
  const store = getLeadStore();
  if (!store) return null;
  const context = await guard(input);
  const checked = checkSiteVisit(input, await knownProject(input.projectSlug), new Date());
  return store.saveSiteVisit(checked, context);
}
