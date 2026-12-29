/**
 * Following a project: setting, confirming, and sending what a person has published since. An
 * update goes to a follower once, and at most one message a day about each project.
 */
import { translatorFor } from '@/i18n/translator-for';
import { isLanguage, type Language } from '@/lib/config/consent';
import type { Email } from '@/lib/email/brevo';
import { log } from '@/lib/ops/log';
import type { WhatsAppTemplate } from '@/lib/sms/whatsapp';
import type { FollowTemplates } from '@/lib/updates/config';
import { wanted } from '@/lib/updates/describe';
import { followConfirmEmail, updateEmail, updatePhoto, updateValues } from '@/lib/updates/message';
import type { FollowRecord, FollowRequest, FollowStore } from '../db/follows';
import type { ProjectUpdate } from '../types';

export interface FollowSenders {
  templates: FollowTemplates;
  /** Languages the templates are approved in. */
  languages: Language[];
  whatsapp(to: string, template: WhatsAppTemplate): Promise<void>;
  email(to: string, email: Email): Promise<void>;
}

export interface FollowDeps {
  store: FollowStore;
  /** The project's published updates, newest first. */
  updates(projectId: string): Promise<ProjectUpdate[]>;
  senders: FollowSenders;
  /** On the live site a number must have been proved by a real code. */
  requireProof: boolean;
}

const BETWEEN_MS = 20 * 60 * 60_000;
/** Brevo's daily limit is shared with alerts, which take what is left. */
const EMAILS_PER_RUN = 100;

const language = (value: string): Language => (isLanguage(value) ? value : 'en');

/** Their own language, unless the WhatsApp template is not approved in it. */
function writtenIn({ senders }: FollowDeps, follow: { channel: string; language: string }) {
  const own = language(follow.language);
  return follow.channel === 'email' || senders.languages.includes(own) ? own : 'en';
}

export async function createWhatsAppFollow(
  deps: FollowDeps,
  request: FollowRequest & { phoneE164: string; verified: boolean; project: string },
): Promise<void> {
  await deps.store.saveWhatsApp(request);
  try {
    await deps.senders.whatsapp(request.phoneE164, {
      name: deps.senders.templates.set,
      language: writtenIn(deps, { channel: 'whatsapp', language: request.language }),
      body: [request.project],
    });
  } catch {
    // The follow stands: the sender has noted why the confirmation did not go.
  }
}

/** Saves what was asked for and sends the link that confirms it. */
export async function requestEmailFollow(
  { store, senders }: FollowDeps,
  request: FollowRequest & { email: string; project: string },
): Promise<void> {
  const id = await store.requestEmail(request);
  const lang = language(request.language);
  await senders.email(
    request.email,
    followConfirmEmail(id, request.project, request.topics, lang, translatorFor(lang)),
  );
}

/** What this follower has not had yet, newest first. */
async function due(deps: FollowDeps, follow: FollowRecord): Promise<ProjectUpdate[]> {
  const published = await deps.updates(follow.projectId);
  const sent = await deps.store.sentUpdates(follow.id);
  return published.filter(
    (u) =>
      !sent.has(u.id) &&
      u.publishedAt != null &&
      Date.parse(u.publishedAt) > follow.confirmedAt!.getTime() &&
      wanted(u.data.kind, follow.topics),
  );
}

async function send(deps: FollowDeps, follow: FollowRecord, updates: ProjectUpdate[]) {
  const { senders } = deps;
  const lang = writtenIn(deps, follow);
  const t = translatorFor(lang);
  if (follow.channel === 'email') {
    const project = { name: follow.project, slug: follow.slug };
    return senders.email(follow.to, updateEmail(follow.id, project, updates, lang, t));
  }
  const photo = senders.templates.photo ? updatePhoto(updates) : null;
  return senders.whatsapp(follow.to, {
    name: photo ? senders.templates.photo! : senders.templates.update,
    language: lang,
    body: updateValues(follow.project, updates, t),
    urlSuffix: follow.slug,
    ...(photo ? { headerImageUrl: photo } : {}),
  });
}

export interface FollowRun {
  sent: number;
  failed: number;
  /** Emails among those sent, for the daily limit. */
  emails: number;
}

/** The daily job. */
export async function runFollows(
  deps: FollowDeps,
  { now = new Date(), dryRun = false }: { now?: Date; dryRun?: boolean } = {},
): Promise<FollowRun> {
  const result: FollowRun = { sent: 0, failed: 0, emails: 0 };
  for (const follow of await deps.store.listActive()) {
    if (!follow.published) continue;
    if (follow.channel === 'whatsapp' && deps.requireProof && !follow.proved) continue;
    if (follow.channel === 'email' && result.emails >= EMAILS_PER_RUN) continue;
    if (follow.lastSentAt && now.getTime() - follow.lastSentAt.getTime() < BETWEEN_MS) continue;
    try {
      const updates = await due(deps, follow);
      if (!updates.length) continue;
      if (!dryRun) {
        await send(deps, follow, updates);
        await deps.store.sent(
          follow.id,
          updates.map((u) => u.id),
          now,
        );
      }
      result.sent += 1;
      if (follow.channel === 'email') result.emails += 1;
    } catch (cause) {
      result.failed += 1;
      log('error', 'follow_failed', {
        follow: follow.id.slice(0, 8),
        reason: cause instanceof Error ? cause.message : 'unknown',
      });
    }
  }
  return result;
}
