'use server';

/** The admin's News screen: read now, publish, dismiss, and the alert feeds. */
import { InputError } from '@/lib/admin-input';
import { isAlertsFeed } from '@/lib/news/sources';
import { publishEvent } from '../db/events';
import { dismissNews, publishNews } from '../db/news';
import { writeSetting } from '../db/settings';
import { FEEDS_KEY, readNews, reportLine } from '../news/read';
import { act, type ActionState } from './act';

export async function readNewsAction(): Promise<ActionState> {
  return act(async () => reportLine(await readNews()));
}

export async function publishNewsAction(id: string): Promise<ActionState> {
  return act(async () => {
    await publishNews(id);
    return 'On the site.';
  });
}

export async function dismissNewsAction(id: string): Promise<ActionState> {
  return act(async () => {
    await dismissNews(id);
    return 'Removed.';
  });
}

export async function publishEventAction(id: string): Promise<ActionState> {
  return act(async () => {
    await publishEvent(id);
    return 'On the site.';
  });
}

/** One address to a line. An empty box removes them all. */
export async function saveFeedsAction(_: ActionState, form: FormData): Promise<ActionState> {
  return act(async () => {
    const lines = String(form.get('feeds') ?? '')
      .split(/\s+/)
      .filter(Boolean);
    const wrong = lines.find((line) => !isAlertsFeed(line));
    if (wrong) {
      throw new InputError(
        `Not a Google Alerts feed: ${wrong.slice(0, 80)}. It starts https://www.google.com/alerts/feeds/`,
      );
    }
    if (lines.length > 20) throw new InputError('Twenty feeds at most.');
    await writeSetting(FEEDS_KEY, [...new Set(lines)]);
    return 'Saved. They are read within the hour.';
  });
}
