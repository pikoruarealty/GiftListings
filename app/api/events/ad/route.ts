/**
 * A sponsored banner was seen or tapped: one is added to that day's total. Nothing about the
 * sender is kept, so it is counted whether or not they accepted the browsing record.
 */
import { countAd } from '@/data/ad-counts';
import { isAutomated } from '@/lib/analytics/events';
import { callerKey, createRateLimiter } from '@/lib/security/rate-limit';

export const dynamic = 'force-dynamic';

const MAX_BYTES = 200;
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const byCaller = createRateLimiter(60, 60_000);
const overall = createRateLimiter(3000, 60_000);
/** Staff looking at their own site are not readers. */
const STAFF = 'better-auth.session_token=';

const done = () => new Response(null, { status: 204 });

export async function POST(request: Request) {
  const { headers } = request;
  if (headers.get('sec-fetch-site') === 'cross-site' || !process.env.DATABASE_URL) return done();
  if (isAutomated(headers.get('user-agent')) || headers.get('cookie')?.includes(STAFF)) {
    return done();
  }
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return done();
  let sent: { id?: unknown; kind?: unknown };
  try {
    sent = (JSON.parse(raw) ?? {}) as typeof sent;
  } catch {
    return done();
  }
  const { id, kind } = sent;
  if (typeof id !== 'string' || !ID.test(id) || (kind !== 'view' && kind !== 'tap')) return done();
  const caller = callerKey(headers);
  if ((caller && !byCaller.allow(caller)) || !overall.allow('all')) return done();
  try {
    await countAd(id, kind);
  } catch {
    console.error('ad count not saved');
  }
  return done();
}
