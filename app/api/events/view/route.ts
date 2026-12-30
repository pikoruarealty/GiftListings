/**
 * One line of the browsing record. The browser sends it only after "Accept". Nothing about the
 * sender is stored beyond the event: no address, no browser name.
 */
import { saveEvent } from '@/data/analytics';
import { deviceOf, isAutomated, readEvent } from '@/lib/analytics/events';
import { callerKey, createRateLimiter } from '@/lib/security/rate-limit';

export const dynamic = 'force-dynamic';

const MAX_BYTES = 1_000;
const byCaller = createRateLimiter(300, 60_000);
const overall = createRateLimiter(6000, 60_000);
/** Staff looking at their own site are not visitors. */
const STAFF = 'better-auth.session_token=';

const done = () => new Response(null, { status: 204 });

export async function POST(request: Request) {
  const { headers } = request;
  if (headers.get('sec-fetch-site') === 'cross-site' || !process.env.DATABASE_URL) return done();
  const userAgent = headers.get('user-agent');
  if (isAutomated(userAgent) || headers.get('cookie')?.includes(STAFF)) return done();
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return done();
  let event = null;
  try {
    event = readEvent(JSON.parse(raw));
  } catch {
    return done();
  }
  const caller = callerKey(headers);
  if (!event || (caller && !byCaller.allow(caller)) || !overall.allow('all')) return done();
  try {
    await saveEvent({ ...event, device: deviceOf(userAgent) });
  } catch {
    console.error('analytics event not saved');
  }
  return done();
}
