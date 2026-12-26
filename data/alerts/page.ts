/** Read for an alert's own page. Server only. */
import 'server-only';
import { createAlertDeps } from '.';
import { viewAlert, type AlertView } from './service';

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function readAlert(id: string): Promise<AlertView | null> {
  return ID.test(id) && process.env.DATABASE_URL ? viewAlert(createAlertDeps(), id) : null;
}
