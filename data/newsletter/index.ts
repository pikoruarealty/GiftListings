/** The newsletter wired to the database and to the sender. Server only. */
import { emailAccount } from '@/lib/alerts/config';
import { sendEmail } from '@/lib/email/brevo';
import { loadDbCatalog } from '../db/load';
import { createDbNewsletterStore } from '../db/newsletter';
import { readSetting, writeSetting } from '../db/settings';
import type { NewsletterDeps } from './service';

export const PAUSED_KEY = 'newsletter:paused';
const KNOWN_KEY = 'newsletter:known_projects';

/** With nothing set up, development prints what would be sent; the live site never gets here. */
function sender(env: NodeJS.ProcessEnv): NewsletterDeps['email'] {
  const account = emailAccount(env);
  return async (to, message) => {
    if (account) return sendEmail(account, to, message);
    if (env.NODE_ENV === 'production') throw new Error('Email is not set up.');
    console.log(`[dev] Email "${message.subject}":\n${message.text}`);
  };
}

async function projects() {
  const catalog = await loadDbCatalog();
  return [...catalog.projects].reverse().map((p) => {
    const block = catalog.index.block.get(p.blockId)!;
    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      developer: catalog.index.developer.get(p.developerId)?.name ?? '',
      blockNo: block.blockNo,
      zoneNo: catalog.index.zone.get(block.zoneId)!.zoneNo,
    };
  });
}

export const createNewsletterDeps = (env: NodeJS.ProcessEnv = process.env): NewsletterDeps => ({
  store: createDbNewsletterStore(),
  projects,
  known: {
    async read() {
      const value = await readSetting(KNOWN_KEY);
      return Array.isArray(value) ? (value as string[]) : null;
    },
    write: (ids) => writeSetting(KNOWN_KEY, ids),
  },
  paused: async () => (await readSetting(PAUSED_KEY)) === true,
  email: sender(env),
  now: () => new Date(),
});
