'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '../auth/session';
import { createDbAlertStore } from '../db/alerts';
import { logAccess } from '../db/privacy';

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** For someone who asks by phone or message to stop. */
export async function stopAlertAsAdminAction(id: string): Promise<{ error: string | null }> {
  const admin = await requireAdmin();
  if (!ID.test(id)) return { error: 'That change is not possible.' };
  try {
    if (!(await createDbAlertStore().stop(id))) return { error: 'That alert is already off.' };
    await logAccess(admin.email, 'stopped alert', id.slice(0, 8));
  } catch {
    console.error('alert stop failed');
    return { error: 'Could not save. Try again.' };
  }
  revalidatePath('/admin/alerts');
  return { error: null };
}
