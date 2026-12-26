/** The CRM's reports: status changes, opt-outs and deletions. Signed with CRM_WEBHOOK_SECRET. */
import { handleCrmReport } from '@/data/crm/webhook';
import { crmSignatureIsValid } from '@/lib/crm/webhook';

export const dynamic = 'force-dynamic';

const MAX_BYTES = 100_000;

export async function POST(request: Request) {
  const secret = process.env.CRM_WEBHOOK_SECRET;
  // Not set up yet: a failure makes the CRM keep the event and try again.
  if (!secret || !process.env.DATABASE_URL) return new Response('Not set up', { status: 503 });
  const raw = new Uint8Array(await request.arrayBuffer());
  const signed = crmSignatureIsValid(
    request.headers.get('x-timestamp'),
    request.headers.get('x-signature'),
    raw,
    secret,
  );
  if (!signed || raw.length > MAX_BYTES) return new Response('Forbidden', { status: 403 });
  try {
    await handleCrmReport(JSON.parse(new TextDecoder().decode(raw)));
  } catch {
    console.error('crm report could not be handled');
    return new Response('Try again', { status: 500 });
  }
  return new Response('OK');
}
