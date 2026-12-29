import 'server-only';
import { revalidatePath } from 'next/cache';
import { InputError } from '@/lib/admin-input';
import { requireAdmin } from '../auth/session';

export type ActionState = {
  error: string | null;
  done?: string;
  /** The screen to go to, for the forms that post to /admin/upload. */
  next?: string;
};

/** Guards, runs, and refreshes the public pages. Only our own messages reach the screen. */
export async function act(work: () => Promise<string | void>): Promise<ActionState> {
  await requireAdmin();
  try {
    const done = await work();
    // Project, listing and home pages are built ahead: any change may show on any of them.
    revalidatePath('/', 'layout');
    return { error: null, done: done || 'Saved.' };
  } catch (cause) {
    if (cause instanceof InputError) return { error: cause.message };
    // redirect() and notFound() work by throwing.
    if (cause && typeof cause === 'object' && 'digest' in cause) throw cause;
    console.error('admin action failed', cause instanceof Error ? cause.message : cause);
    return { error: 'Something went wrong. Nothing was saved.' };
  }
}
