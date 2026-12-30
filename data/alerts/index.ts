/** The alert service wired to the database and to whichever senders are set up. Server only. */
import { whatsAppAlerts, emailAccount } from '@/lib/alerts/config';
import { parseListingsParams, toProjectQuery } from '@/lib/listings-params';
import { sendEmail } from '@/lib/email/brevo';
import { sendTemplate, sendText } from '@/lib/sms/whatsapp';
import { maskPhone } from '@/lib/ops/log';
import { createBlockRepository } from '../catalog/block-repository';
import { createDeveloperRepository } from '../catalog/developer-repository';
import { createProjectRepository } from '../catalog/project-repository';
import { createDbAlertStore } from '../db/alerts';
import { loadDbCatalog } from '../db/load';
import { localizeCatalog } from '../catalog/localize';
import type { Language } from '@/lib/config/consent';
import type { AlertDeps, AlertSenders, Found } from './service';

/**
 * With nothing set up, development prints what would be sent (links included, so they can be
 * tried). The live site never gets here: it does not offer a way that is not set up.
 */
function senders(env: NodeJS.ProcessEnv): AlertSenders {
  const whatsapp = whatsAppAlerts(env);
  const email = emailAccount(env);
  const print = (what: string) => {
    if (env.NODE_ENV === 'production') throw new Error('Alerts are not set up.');
    console.log(`[dev] ${what}`);
  };
  return {
    templates: whatsapp?.templates ?? {
      set: 'gcd_alert_set',
      match: 'gcd_alert_match',
      matches: 'gcd_alert_matches',
    },
    languages: whatsapp?.languages ?? ['en', 'hi', 'gu'],
    whatsapp: async (to, template) =>
      whatsapp
        ? sendTemplate(whatsapp, to, template)
        : print(
            `WhatsApp ${template.name} (${template.language}) to ${maskPhone(to)}: ${template.body.join(' | ')}${template.urlSuffix ? ` -> ${template.urlSuffix}` : ''}`,
          ),
    reply: async (to, text) =>
      whatsapp ? sendText(whatsapp, to, text) : print(`WhatsApp to ${maskPhone(to)}: ${text}`),
    email: async (to, message) =>
      email ? sendEmail(email, to, message) : print(`Email "${message.subject}":\n${message.text}`),
  };
}

export function createAlertDeps(env: NodeJS.ProcessEnv = process.env): AlertDeps {
  // Read once however many alerts are looked at.
  let catalog: ReturnType<typeof loadDbCatalog> | null = null;
  const load = () => (catalog ??= loadDbCatalog());

  async function search(query: string, language: Language = 'en'): Promise<Found> {
    // Names in the language the message is written in.
    const translated = async () => localizeCatalog(await load(), language);
    const projects = createProjectRepository(translated, () => false);
    const blocks = createBlockRepository(translated);
    const developers = createDeveloperRepository(translated);
    const params = parseListingsParams(Object.fromEntries(new URLSearchParams(query)));
    const [picked, developer, names] = await Promise.all([
      Promise.all(params.blockSlugs.map((slug) => blocks.getBySlug(slug, params.mode))),
      params.developerSlug ? developers.getBySlug(params.developerSlug) : null,
      projects.listFilterOptions(params.mode),
    ]);
    const { items: listed, journeysUnavailable } = await projects.list({
      ...toProjectQuery(params, {
        blockIds: picked.flatMap((b) => (b ? [b.id] : [])),
        developerId: developer?.id,
      }),
      page: 1,
      pageSize: 500,
    });
    // A part of a floor is a question for the owner, not yet a match worth a message.
    const items = listed.filter(
      (p) => !p.match?.some((point) => point.ask === 'area' && point.fit?.kind === 'part'),
    );
    return { params, projects: items, names, unmeasured: journeysUnavailable };
  }

  return {
    store: createDbAlertStore(),
    search,
    senders: senders(env),
    requireProof: env.NODE_ENV === 'production',
  };
}
