'use server';

/** The admin's updates: check GujRERA, publish, take down, write a note, stop a follower. */
import { InputError, need, oneOf, ticked } from '@/lib/admin-input';
import { todayInIndia } from '@/lib/dates';
import { bannedWord } from '@/lib/rules/wording';
import { removeUpload } from '@/lib/uploads';
import { requireAdmin } from '../auth/session';
import { createDbFollowStore } from '../db/follows';
import { logAccess } from '../db/privacy';
import {
  dismissUpdate,
  getUpdate,
  publishDraft,
  publishedRegistrations,
  saveDraft,
} from '../db/updates';
import { checkPublished } from '../updates/check';
import { act, type ActionState } from './act';

export async function checkGujreraAction(): Promise<ActionState> {
  return act(async () => {
    const { checked, drafts, failed } = await checkPublished();
    const read = `Checked ${checked} registrations, ${drafts} updates to review.`;
    return failed.length ? `${read} Not read: ${failed.join('; ')}` : read;
  });
}

/** A ticked "keep:<address>" box is a picture to keep. */
export async function publishUpdateAction(id: string, _: ActionState, form: FormData) {
  return act(async () => {
    const update = await getUpdate(id);
    if (!update || update.status !== 'draft') throw new InputError('That is no longer a draft.');
    const keep = new Set(ticked(form, 'keep:'));
    const kept = update.photos.filter((p) => keep.has(p.url));
    if (!(await publishDraft(id, kept))) throw new InputError('That is no longer a draft.');
    for (const p of update.photos) if (!keep.has(p.url)) await removeUpload(p.url);
    return 'Published. Followers get it with the next daily send.';
  });
}

export async function dismissUpdateAction(id: string): Promise<ActionState> {
  return act(async () => {
    const update = await getUpdate(id);
    if (!update || !(await dismissUpdate(id))) throw new InputError('No such update.');
    for (const p of update.photos) await removeUpload(p.url);
    return 'Removed.';
  });
}

export async function addNoteAction(_: ActionState, form: FormData) {
  return act(async () => {
    const projects = [...new Set((await publishedRegistrations()).map((r) => r.projectId))];
    const projectId = oneOf(form, 'projectId', projects, 'project');
    const title = need(form, 'title', 'Title', 80);
    const body = need(form, 'body', 'Note', 500);
    const word = bannedWord(`${title} ${body}`);
    if (word) throw new InputError(`Take out "${word}": the site never says it.`);
    await saveDraft({ projectId, data: { kind: 'note', title, body }, asOf: todayInIndia() });
    return 'Saved as a draft. Publish it below.';
  });
}

/** For someone who asks by phone or message to stop. */
export async function stopFollowerAction(id: string): Promise<ActionState> {
  const admin = await requireAdmin();
  return act(async () => {
    if (!(await createDbFollowStore().stop(id))) throw new InputError('Already off.');
    await logAccess(admin.email, 'stopped updates', id.slice(0, 8));
  });
}
