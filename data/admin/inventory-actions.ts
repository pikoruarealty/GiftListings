'use server';

import { InputError } from '@/lib/admin-input';
import { checkInventory, summaryText } from '../inventory/check';
import { act, type ActionState } from './act';

export async function checkUnitsAction(): Promise<ActionState> {
  return act(async () => summaryText(await checkInventory()));
}

/** Uses the filing that was held back, after a person has looked at why. */
export async function acceptReadingAction(registrationNo: string): Promise<ActionState> {
  return act(async () => {
    const found = await checkInventory({ registrationNo, accept: true });
    if (!found.checked) throw new InputError(summaryText(found));
    return summaryText(found);
  });
}
