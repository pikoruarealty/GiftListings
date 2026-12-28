/**
 * Setting, confirming, stopping and sending alerts. Matching is the listing's own (data/catalog):
 * an alert is a listing search, and a project is sent once, when it newly matches.
 */
import { listingsHref, parseListingsParams, type ListingsParams } from '@/lib/listings-params';
import { confirmEmail, describeSearch, matchEmail, projectLines } from '@/lib/alerts/message';
import type { FilterNames } from '@/lib/active-filters';
import type { Email } from '@/lib/email/brevo';
import type { WhatsAppTemplate } from '@/lib/sms/whatsapp';
import { isLanguage, type Language } from '@/lib/config/consent';
import { translatorFor } from '@/i18n/translator-for';
import { log } from '@/lib/ops/log';
import type { AlertRecord, AlertRequest, AlertStore } from '../db/alerts';
import type { ProjectSummary } from '../types';

export interface Found {
  params: ListingsParams;
  projects: ProjectSummary[];
  names: FilterNames;
  /** Travel times could not be had, so the list ignores the time limit asked for. */
  unmeasured?: boolean;
}

export interface AlertSenders {
  templates: { set: string; match: string; matches: string };
  /** Languages the templates are approved in. */
  languages: Language[];
  whatsapp(to: string, template: WhatsAppTemplate): Promise<void>;
  /** A plain reply, to someone who has just written. */
  reply(to: string, text: string): Promise<void>;
  email(to: string, email: Email): Promise<void>;
}

export interface AlertDeps {
  store: AlertStore;
  /** With project and developer names in `language`, where translated. */
  search(query: string, language?: Language): Promise<Found>;
  senders: AlertSenders;
  /** On the live site a number must have been proved by a real code. */
  requireProof: boolean;
}

/** One message a day: a little short of 24 hours, so a daily job never skips a day. */
const BETWEEN_MS = 20 * 60 * 60_000;
/** Brevo's free plan has a daily limit, which confirmations share. */
export const EMAILS_PER_RUN = 250;

const language = (value: string): Language => (isLanguage(value) ? value : 'en');

/** The query as it is kept: the filters alone, without page, order or the typed words. */
export function alertQuery(query: string): string {
  const params = parseListingsParams(Object.fromEntries(new URLSearchParams(query)));
  return (
    listingsHref({ ...params, sort: 'relevance', page: 1, asked: undefined }).split('?')[1] ?? ''
  );
}

export async function createWhatsAppAlert(
  { store, search, senders }: AlertDeps,
  request: AlertRequest & { phoneE164: string; verified: boolean },
): Promise<void> {
  const query = alertQuery(request.query);
  const found = await search(query);
  const id = await store.saveWhatsApp({ ...request, query });
  await store.remember(
    id,
    found.projects.map((p) => p.id),
  );
  const approved = language(request.language);
  const inLanguage = senders.languages.includes(approved) ? approved : 'en';
  try {
    await senders.whatsapp(request.phoneE164, {
      name: senders.templates.set,
      language: inLanguage,
      body: [describeSearch(found.params, found.names, translatorFor(inLanguage))],
    });
  } catch {
    // The alert stands: the sender has noted why the confirmation did not go.
  }
}

/** Saves what was asked for and sends the link that confirms it. */
export async function requestEmailAlert(
  { store, search, senders }: AlertDeps,
  request: AlertRequest & { email: string },
): Promise<void> {
  const query = alertQuery(request.query);
  const found = await search(query);
  const id = await store.requestEmail({ ...request, query });
  const lang = language(request.language);
  const t = translatorFor(lang);
  await senders.email(
    request.email,
    confirmEmail(id, describeSearch(found.params, found.names, t), lang, t),
  );
}

export async function confirmAlert({ store, search }: AlertDeps, id: string): Promise<boolean> {
  const alert = await store.get(id);
  if (!alert) return false;
  const found = await search(alert.pending?.query ?? alert.query);
  // Noted before it starts, so the job cannot send what is already there.
  await store.remember(
    id,
    found.projects.map((p) => p.id),
  );
  return store.confirm(id);
}

/** The language a message goes out in: their own, unless its WhatsApp template is not approved. */
function writtenIn({ senders }: AlertDeps, alert: AlertRecord): Language {
  const own = language(alert.language);
  return alert.channel === 'email' || senders.languages.includes(own) ? own : 'en';
}

async function send(
  deps: AlertDeps,
  alert: AlertRecord,
  found: Found,
  fresh: ProjectSummary[],
): Promise<void> {
  const { senders } = deps;
  const lang = writtenIn(deps, alert);
  const t = translatorFor(lang);
  const search = describeSearch(found.params, found.names, t);
  const lines = fresh.map((p) => ({ slug: p.slug, lines: projectLines(p, found.params.offer, t) }));

  if (alert.channel === 'email') {
    return senders.email(alert.to, matchEmail(alert.id, search, lines, lang, t));
  }
  const first = lines[0]!;
  const { name, matches, location, price } = first.lines;
  return senders.whatsapp(
    alert.to,
    lines.length === 1
      ? {
          name: senders.templates.match,
          language: lang,
          body: [name, matches, location, price, search],
          urlSuffix: first.slug,
        }
      : {
          name: senders.templates.matches,
          language: lang,
          body: [String(lines.length), name, matches, price, search],
          urlSuffix: alert.id,
        },
  );
}

export interface RunResult {
  sent: number;
  failed: number;
}

/** The daily job. */
export async function runAlerts(
  deps: AlertDeps,
  {
    now = new Date(),
    dryRun = false,
    emailBudget = EMAILS_PER_RUN,
  }: { now?: Date; dryRun?: boolean; emailBudget?: number } = {},
): Promise<RunResult> {
  const result: RunResult = { sent: 0, failed: 0 };
  let emails = 0;
  for (const alert of await deps.store.listActive()) {
    if (alert.channel === 'whatsapp' && deps.requireProof && !alert.proved) continue;
    if (alert.channel === 'email' && emails >= emailBudget) continue;
    if (alert.lastSentAt && now.getTime() - alert.lastSentAt.getTime() < BETWEEN_MS) continue;
    try {
      const found = await deps.search(alert.query, writtenIn(deps, alert));
      // Better a day late than a message about projects that are not near at all.
      if (found.unmeasured) throw new Error('travel times unavailable');
      const known = await deps.store.knownProjects(alert.id);
      const fresh = found.projects.filter((p) => !known.has(p.id));
      if (!fresh.length) continue;
      if (!dryRun) {
        await send(deps, alert, found, fresh);
        await deps.store.sent(
          alert.id,
          fresh.map((p) => p.id),
          now,
        );
      }
      result.sent += 1;
      if (alert.channel === 'email') emails += 1;
    } catch (cause) {
      result.failed += 1;
      log('error', 'alert_failed', {
        alert: alert.id.slice(0, 8),
        reason: cause instanceof Error ? cause.message : 'unknown',
      });
    }
  }
  return result;
}

/** "STOP" sent to us on WhatsApp: it ends alerts and anything else kept by number (`others`). */
export async function stopFromWhatsApp(
  { store, senders }: AlertDeps,
  phoneE164: string,
  others: Pick<AlertStore, 'stopByPhone'>[] = [],
): Promise<void> {
  let stopped: string | null = null;
  for (const kept of [store, ...others]) {
    const found = await kept.stopByPhone(phoneE164);
    stopped ??= found;
  }
  if (stopped === null) return;
  const t = translatorFor(language(stopped));
  try {
    await senders.reply(
      phoneE164,
      t('Your alerts are stopped. You can set them again on the site.'),
    );
  } catch {
    // Stopped either way.
  }
}

export interface AlertView {
  channel: AlertRecord['channel'];
  confirmed: boolean;
  stopped: boolean;
  /** An email alert with a change (or itself) waiting for the confirm button. */
  waiting: boolean;
  search: Found;
}

/** What the alert's own page shows. No number or address. */
export async function viewAlert(
  { store, search }: AlertDeps,
  id: string,
): Promise<AlertView | null> {
  const alert = await store.get(id);
  if (!alert) return null;
  return {
    channel: alert.channel,
    confirmed: alert.confirmed,
    stopped: alert.stopped,
    waiting: alert.channel === 'email' && (!alert.confirmed || !!alert.pending),
    search: await search(alert.pending?.query ?? alert.query),
  };
}
