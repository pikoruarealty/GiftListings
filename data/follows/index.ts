/** Following wired to the database and to whichever senders are set up. Server only. */
import { emailAccount } from '@/lib/alerts/config';
import { sendEmail } from '@/lib/email/brevo';
import { maskPhone } from '@/lib/ops/log';
import { sendTemplate } from '@/lib/sms/whatsapp';
import { whatsAppFollows } from '@/lib/updates/config';
import { createDbFollowStore } from '../db/follows';
import { updatesOf } from '../db/updates';
import type { FollowDeps, FollowSenders } from './service';

/** With nothing set up, development prints what would be sent; the live site never gets here. */
function senders(env: NodeJS.ProcessEnv): FollowSenders {
  const whatsapp = whatsAppFollows(env);
  const email = emailAccount(env);
  const print = (what: string) => {
    if (env.NODE_ENV === 'production') throw new Error('Updates are not set up.');
    console.log(`[dev] ${what}`);
  };
  return {
    templates: whatsapp?.templates ?? {
      set: 'gcd_follow_set',
      update: 'gcd_project_update',
      photo: 'gcd_project_update_photo',
    },
    languages: whatsapp?.languages ?? ['en', 'hi', 'gu'],
    whatsapp: async (to, template) =>
      whatsapp
        ? sendTemplate(whatsapp, to, template)
        : print(
            `WhatsApp ${template.name} (${template.language}) to ${maskPhone(to)}: ${template.body.join(' | ')}${template.headerImageUrl ? ` [photo ${template.headerImageUrl}]` : ''}`,
          ),
    email: async (to, message) =>
      email ? sendEmail(email, to, message) : print(`Email "${message.subject}":\n${message.text}`),
  };
}

export function createFollowDeps(env: NodeJS.ProcessEnv = process.env): FollowDeps {
  return {
    store: createDbFollowStore(),
    updates: (projectId) => updatesOf(projectId, 'published'),
    senders: senders(env),
    requireProof: env.NODE_ENV === 'production',
  };
}
