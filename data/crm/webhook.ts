/** Server only. */
import 'server-only';
import { createDbCrmStore } from '../db/crm';
import { applyCrmEvent } from './sync';

export async function handleCrmReport(payload: unknown): Promise<void> {
  if (!payload || typeof payload !== 'object') return;
  await applyCrmEvent(createDbCrmStore(), payload as Record<string, unknown>);
}
