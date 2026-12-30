'use server';

/**
 * Stores what a visitor sent. A server action takes input from anyone, so everything is checked
 * here and the project's name and unit come from the catalogue, not from the request.
 */
import { headers } from 'next/headers';
import { after } from 'next/server';
import { deviceOf, readVisitorRef } from '@/lib/analytics/events';
import { checkEnquiry, checkSiteVisit, type KnownProject } from '@/lib/lead-input';
import { callerKey, createRateLimiter } from '@/lib/security/rate-limit';
import { sendWaitingToCrm } from './crm';
import { acceptedVisitDays, crmVisitSlots } from './crm/reads';
import { getLeadStore, getProjectRepository, getSession } from './index';
import type {
  EnquiryInput,
  EnquiryRecord,
  SiteVisitInput,
  VerificationToken,
  VisitChange,
} from './types';

const PER_WINDOW = 20;
const WINDOW_MS = 10 * 60_000;
const byPhone = createRateLimiter(PER_WINDOW, WINDOW_MS);
const byCaller = createRateLimiter(PER_WINDOW * 3, WINDOW_MS);

async function guard(token: VerificationToken, visitor?: unknown) {
  const session = getSession(token);
  if (!session) throw new Error('Not verified.');
  const request = await headers();
  const caller = callerKey(request);
  if (!byPhone.allow(session.phoneE164) || (caller && !byCaller.allow(caller))) {
    throw new Error('Too many requests.');
  }
  return {
    userAgent: request.get('user-agent')?.slice(0, 300) ?? null,
    verified: session.verified,
    phoneE164: session.phoneE164,
    browser: readVisitorRef(visitor),
    device: deviceOf(request.get('user-agent')),
  };
}

async function knownProject(slug: unknown): Promise<KnownProject | null> {
  // In English whatever the page's language: this name is stored with the lead.
  return typeof slug === 'string' ? getProjectRepository({ english: true }).getBySlug(slug) : null;
}

export async function storeEnquiryAction(input: EnquiryInput, visitor?: unknown) {
  const store = getLeadStore();
  if (!store) return null;
  const context = await guard(input.token, visitor);
  const saved = await store.saveEnquiry(
    checkEnquiry(input, await knownProject(input.projectSlug)),
    context,
  );
  // After the visitor has their answer: the CRM being slow or down is not theirs to wait for.
  after(sendWaitingToCrm);
  return saved;
}

export async function storeSiteVisitAction(input: SiteVisitInput, visitor?: unknown) {
  const store = getLeadStore();
  if (!store) return null;
  const context = await guard(input.token, visitor);
  const now = new Date();
  const checked = checkSiteVisit(
    input,
    await knownProject(input.projectSlug),
    now,
    await acceptedVisitDays(now),
  );
  const saved = await store.saveSiteVisit(checked, context);
  after(sendWaitingToCrm);
  return saved;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Moves or cancels a visit booked with the session's number. Null without a database. In test
 * mode a session proves no number, but the visit's id is known only to the device that booked it.
 */
export async function changeVisitAction(
  token: VerificationToken,
  id: string,
  change: VisitChange,
): Promise<boolean | null> {
  const store = getLeadStore();
  if (!store) return null;
  const { phoneE164 } = await guard(token);
  if (typeof id !== 'string' || !UUID.test(id)) return false;
  let checked: VisitChange;
  if (change && 'scheduledAt' in change) {
    const days = await acceptedVisitDays();
    const open = days.some((d) => d.slots.some((s) => s.iso === change.scheduledAt));
    if (!open) return false;
    checked = { scheduledAt: change.scheduledAt };
  } else if (change && change.cancel === true) {
    checked = { cancel: true };
  } else return false;
  const changed = await store.changeVisit(id, phoneE164, checked);
  if (changed) after(sendWaitingToCrm);
  return changed;
}

/** Takes back a quotation or virtual tour request. Null without a database. */
export async function cancelEnquiryAction(
  token: VerificationToken,
  id: string,
): Promise<boolean | null> {
  const store = getLeadStore();
  if (!store) return null;
  const { phoneE164 } = await guard(token);
  if (typeof id !== 'string' || !UUID.test(id)) return false;
  return store.cancelEnquiry(id, phoneE164);
}

/** The CRM's visit times, for choosing a new one. Null: the browser uses our own hours. */
export async function visitSlotsAction(): Promise<string[] | null> {
  return crmVisitSlots();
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
