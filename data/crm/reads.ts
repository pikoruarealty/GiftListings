/**
 * Visit times and advisors from the CRM. Server only. A page waits on these, so the wait is short,
 * answers are kept for a little while, and any failure means "use our own".
 */
import { crmConfig, crmRequest } from '@/lib/crm/client';
import { advisorFor, advisorsFrom, slotsFrom } from '@/lib/crm/reads';
import { offeredDays, visitDateRange, visitDays, type VisitDay } from '@/lib/visit-slots';

const WAIT_MS = 2500;
const SLOTS_FOR_MS = 60_000;
const ADVISORS_FOR_MS = 5 * 60_000;
/** A CRM that is down is not asked again by every page view. */
const FAILED_FOR_MS = 30_000;

const held = new Map<string, { until: number; value: Promise<unknown> }>();

/** Null while the CRM is not set up or does not answer. */
function read(path: string, keepMs: number, now = Date.now()): Promise<unknown> {
  const config = crmConfig();
  if (!config) return Promise.resolve(null);
  const kept = held.get(path);
  if (kept && kept.until > now) return kept.value;
  const entry = { until: now + keepMs, value: Promise.resolve<unknown>(null) };
  entry.value = crmRequest(config, { method: 'GET', path, timeoutMs: WAIT_MS }).catch(() => {
    entry.until = Date.now() + FAILED_FOR_MS;
    return null;
  });
  // One path a day for slots and one for advisors: cleared out rather than left to grow.
  if (held.size > 10) held.clear();
  held.set(path, entry);
  return entry.value;
}

/** The CRM's bookable times, or null to use our own hours. Hours are the same for every project. */
export async function crmVisitSlots(now = new Date()): Promise<string[] | null> {
  const { from, to } = visitDateRange(now);
  const slots = slotsFrom(await read(`/visit-slots?from=${from}&to=${to}`, SLOTS_FOR_MS));
  return slots.length ? slots : null;
}

/** Every time a booking is accepted for: what was offered, and our own hours if the CRM dropped. */
export async function acceptedVisitDays(now = new Date()): Promise<VisitDay[]> {
  return [...offeredDays(now, await crmVisitSlots(now)), ...visitDays(now)];
}

export async function crmAdvisor(slug: string) {
  return advisorFor(advisorsFrom(await read('/advisors', ADVISORS_FOR_MS)), slug);
}
