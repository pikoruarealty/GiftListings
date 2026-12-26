/**
 * Meta's WhatsApp webhook. Its address is given to Meta with WHATSAPP_WEBHOOK_VERIFY_TOKEN;
 * every report must be signed with the app's secret (WHATSAPP_APP_SECRET) or it is refused.
 */
import { handleWhatsAppReport } from '@/data/alerts/webhook';
import { signatureIsValid, verifySubscription } from '@/lib/sms/whatsapp-webhook';

export const dynamic = 'force-dynamic';

/** Reports are small; anything bigger is not Meta's. */
const MAX_BYTES = 200_000;

export function GET(request: Request) {
  const challenge = verifySubscription(
    new URL(request.url).searchParams,
    process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN,
  );
  return challenge === null
    ? new Response('Forbidden', { status: 403 })
    : new Response(challenge, { headers: { 'Content-Type': 'text/plain' } });
}

export async function POST(request: Request) {
  const raw = await request.text();
  const signed = signatureIsValid(
    raw,
    request.headers.get('x-hub-signature-256'),
    process.env.WHATSAPP_APP_SECRET,
  );
  if (!signed || raw.length > MAX_BYTES) return new Response('Forbidden', { status: 403 });
  try {
    await handleWhatsAppReport(JSON.parse(raw));
  } catch {
    // Meta sends it again after a failure. Not logged: the report holds numbers and messages.
    console.error('whatsapp report could not be handled');
    return new Response('Try again', { status: 500 });
  }
  return new Response('OK');
}
