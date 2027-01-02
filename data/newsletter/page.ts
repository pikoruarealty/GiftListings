/** Read for a subscription's own page. No address leaves here. Server only. */
import 'server-only';
import { createDbNewsletterStore } from '../db/newsletter';

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function readSubscription(
  id: string,
): Promise<{ confirmed: boolean; stopped: boolean } | null> {
  if (!ID.test(id) || !process.env.DATABASE_URL) return null;
  const found = await createDbNewsletterStore().get(id);
  return found ? { confirmed: !!found.confirmedAt, stopped: !!found.stoppedAt } : null;
}
