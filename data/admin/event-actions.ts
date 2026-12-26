'use server';

/** The admin's event forms. Each checks the admin first: a page is not a guard. */
import { InputError, date, need, oneOf, text } from '@/lib/admin-input';
import { todayInIndia } from '@/lib/dates';
import { bannedWord } from '@/lib/rules/wording';
import * as store from '../db/events';
import * as t from '../db/schema';
import { act, type ActionState } from './act';

function link(form: FormData, name: string, label: string): string | null {
  const url = text(form, name, 300);
  if (url && !/^https:\/\//.test(url)) throw new InputError(`${label} starts with https://.`);
  return url;
}

export async function saveEventAction(id: string | null, _: ActionState, form: FormData) {
  return act(async () => {
    const startsOn = date(form, 'startsOn', 'First day');
    if (!startsOn) throw new InputError('The first day is needed.');
    const endsOn = date(form, 'endsOn', 'Last day') ?? startsOn;
    if (endsOn < startsOn) throw new InputError('The last day is before the first.');
    const checkedOn = date(form, 'checkedOn', 'Checked on') ?? todayInIndia();
    if (checkedOn > todayInIndia()) throw new InputError('Checked on cannot be in the future.');
    const summary = text(form, 'summary', 600) ?? '';
    const word = bannedWord(summary);
    if (word) throw new InputError(`Take out "${word}": the site never says it.`);
    await store.saveEvent(id, {
      title: need(form, 'title', 'Title', 160),
      summary,
      startsOn,
      endsOn,
      venue: text(form, 'venue', 160),
      organiser: text(form, 'organiser', 160),
      url: link(form, 'url', 'The event page'),
      sourceName: need(form, 'sourceName', 'Where we learned of it', 120),
      sourceUrl: link(form, 'sourceUrl', "The source's address"),
      checkedOn,
      publishStatus: oneOf(form, 'publishStatus', t.publishStatus.enumValues, 'state'),
    });
  });
}

export async function deleteEventAction(id: string) {
  return act(() => store.deleteEvent(id));
}
