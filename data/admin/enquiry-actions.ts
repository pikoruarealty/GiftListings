'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '../auth/session';
import { setFollowUp } from '../db/lead-admin';
import type { AdminLead, FollowUp } from '../types';

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STEPS: FollowUp[] = ['new', 'contacted', 'closed'];

export async function setFollowUpAction(
  type: AdminLead['type'],
  id: string,
  followUp: FollowUp,
): Promise<{ error: string | null }> {
  await requireAdmin();
  if (!['enquiry', 'site_visit'].includes(type) || !ID.test(id) || !STEPS.includes(followUp)) {
    return { error: 'That change is not possible.' };
  }
  try {
    if (!(await setFollowUp(type, id, followUp)))
      return { error: 'That enquiry no longer exists.' };
  } catch {
    // Not logged in detail: the values around a lead are personal.
    console.error('follow-up change failed');
    return { error: 'Could not save. Try again.' };
  }
  revalidatePath('/admin/enquiries');
  return { error: null };
}
