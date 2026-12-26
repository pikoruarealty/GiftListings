/** A tap on Call or WhatsApp, passed on to the CRM. Nothing is stored or logged here. */
import { after } from 'next/server';
import { randomUUID } from 'node:crypto';
import { crmConfig, crmRequest } from '@/lib/crm/client';
import { contactClick } from '@/lib/crm/click';
import { callerKey, createRateLimiter } from '@/lib/security/rate-limit';

export const dynamic = 'force-dynamic';

const MAX_BYTES = 5_000;
const byCaller = createRateLimiter(10, 60_000);
/** Taps share the CRM's 300 a minute with leads, which must never be crowded out. */
const overall = createRateLimiter(60, 60_000);

const done = () => new Response(null, { status: 204 });

export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return done();
  const config = crmConfig();
  if (!config) return done();
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return done();
  let click = null;
  try {
    click = contactClick(JSON.parse(raw));
  } catch {
    return done();
  }
  const caller = callerKey(request.headers);
  if (!click || (caller && !byCaller.allow(caller)) || !overall.allow('all')) return done();
  const body = { externalId: randomUUID(), at: new Date().toISOString(), ...click };
  // One try: a lost count matters less than a visitor kept waiting.
  after(() =>
    crmRequest(config, { method: 'POST', path: '/events/contact-click', body }).catch(() => null),
  );
  return done();
}
