/** What Meta reports: failed deliveries, and people writing "STOP". Server only. */
import 'server-only';
import { failedDeliveries, stopRequests } from '@/lib/sms/whatsapp-webhook';
import { log, maskPhone } from '@/lib/ops/log';
import { createDbFollowStore } from '../db/follows';
import { createAlertDeps } from '.';
import { stopFromWhatsApp } from './service';

export async function handleWhatsAppReport(payload: unknown): Promise<void> {
  for (const failure of failedDeliveries(payload)) {
    log('warn', 'whatsapp_not_delivered', {
      phone: maskPhone(failure.recipient),
      codes: failure.codes.join(','),
    });
  }
  const numbers = stopRequests(payload);
  if (!numbers.length || !process.env.DATABASE_URL) return;
  const deps = createAlertDeps();
  const follows = createDbFollowStore();
  for (const number of numbers) await stopFromWhatsApp(deps, number, [follows]);
}
