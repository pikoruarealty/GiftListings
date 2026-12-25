'use server';

/** What staff do about privacy requests. Every action checks the admin and leaves a record. */
import { revalidatePath } from 'next/cache';
import { InputError, need, oneOf } from '@/lib/admin-input';
import { formatDate } from '@/lib/format';
import { requireAdmin } from '../auth/session';
import * as privacy from '../db/privacy';
import type { ActionState } from './act';

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function record(
  subject: string,
  action: string,
  work: () => Promise<string>,
): Promise<ActionState> {
  const admin = await requireAdmin();
  try {
    const done = await work();
    await privacy.logAccess(admin.email, action, subject);
    revalidatePath('/admin/privacy');
    revalidatePath('/admin/enquiries');
    return { error: null, done };
  } catch (cause) {
    if (cause instanceof InputError) return { error: cause.message };
    // Not logged in detail: the values around a request are personal.
    console.error('privacy action failed');
    return { error: 'Something went wrong. Nothing was saved.' };
  }
}

function idOf(value: string): string {
  if (!ID.test(value)) throw new InputError('No such record.');
  return value;
}

export async function answerRequestAction(
  requestId: string,
  reference: string,
  _: ActionState,
  form: FormData,
) {
  return record(reference, 'answered a privacy request', async () => {
    const status = oneOf(form, 'status', ['done', 'refused'] as const, 'result');
    const response = need(form, 'response', 'What was done or why not', 1000);
    if (!(await privacy.resolveRequest(idOf(requestId), status, response))) {
      throw new InputError('That request is already answered.');
    }
    return 'Answered. Tell the person: the site does not send it.';
  });
}

export async function stopContactingAction(customerId: string, reference: string) {
  return record(reference, 'stopped contact', async () => {
    await privacy.stopContacting(idOf(customerId));
    return 'Marked do not contact.';
  });
}

export async function eraseAction(
  customerId: string,
  reference: string,
  _: ActionState,
  form: FormData,
) {
  return record(reference, 'erased personal data', async () => {
    if (form.get('sure') !== 'on') throw new InputError('Tick the box to erase.');
    const result = await privacy.erasePerson(idOf(customerId));
    if (result === 'early') {
      throw new InputError('The law asks us to keep this for a year from the last contact.');
    }
    if (result === 'none') throw new InputError('Already erased.');
    return `Erased on ${formatDate(new Date().toISOString().slice(0, 10))}.`;
  });
}
