/**
 * One line of the browsing record. The browser sends it only after "Accept". Nothing about the
 * sender is stored beyond the event: no address, no browser name.
 */
import { saveBrowsingEvent } from '@/data/browsing';
import { deviceOf, isAutomated, readBrowsingEvent } from '@/lib/browsing';
import { callerKey, createRateLimiter } from '@/lib/security/rate-limit';

export const dynamic = 'force-dynamic';

const MAX_BYTES = 1_000;
const byCaller = createRateLimiter(120, 60_000);
const overall = createRateLimiter(3000, 60_000);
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
    event = readBrowsingEvent(JSON.parse(raw));
  } catch {
    return done();
  }
  const caller = callerKey(headers);
  if (!event || (caller && !byCaller.allow(caller)) || !overall.allow('all')) return done();
  try {
    await saveBrowsingEvent({ ...event, device: deviceOf(userAgent) });
  } catch {
    console.error('browsing event not saved');
  }
  return done();
}
