'use server';

/** The admin's only say in the newsletter: stop it going, or let it go again. */
import { writeSetting } from '../db/settings';
import { PAUSED_KEY } from '../newsletter';
import { act, type ActionState } from './act';

export async function pauseNewsletterAction(paused: boolean): Promise<ActionState> {
  return act(async () => {
    await writeSetting(PAUSED_KEY, paused);
    return paused ? 'Paused.' : 'Sending again.';
  });
}
