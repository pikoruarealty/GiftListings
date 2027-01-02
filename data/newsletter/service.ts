/**
 * Subscribing, and the job that decides whether an issue goes and sends it (`lib/newsletter/rules`).
 * Everything in an issue is already on the site; no one presses send.
 */
import { translatorFor } from '@/i18n/translator-for';
import { isLanguage } from '@/lib/config/consent';
import { addDays, todayInIndia } from '@/lib/dates';
import type { Email } from '@/lib/email/brevo';
import { issueEmail, newsletterConfirmEmail } from '@/lib/newsletter/message';
import {
  DAILY_LIMIT,
  EVENT_AHEAD_DAYS,
  inSendingHours,
  pick,
  verdict,
  WINDOW_DAYS,
  type Candidates,
  type Picked,
  type Verdict,
} from '@/lib/newsletter/rules';
import { log } from '@/lib/ops/log';
import type { Issue, NewsletterStore, Subscription } from '../db/newsletter';

export interface NewsletterDeps {
  store: NewsletterStore;
  /** Every published building, newest first. */
  projects(): Promise<Candidates['projects']>;
  /** The buildings readers have been told of, or that were listed before anyone read. */
  known: { read(): Promise<string[] | null>; write(ids: string[]): Promise<void> };
  paused(): Promise<boolean>;
  email(to: string, email: Email): Promise<void>;
  now(): Date;
}

export async function requestSubscription(
  { store, email, now }: NewsletterDeps,
  asked: Subscription,
): Promise<void> {
  const id = await store.request(asked, now());
  const lang = isLanguage(asked.language) ? asked.language : 'en';
  await email(asked.email, newsletterConfirmEmail(id, lang, translatorFor(lang)));
}

export interface Draft extends Picked {
  verdict: Verdict;
}

/** What the next issue would hold today, and whether it would go. Reads only. */
export async function nextIssue(deps: NewsletterDeps): Promise<Draft> {
  const today = todayInIndia(deps.now());
  const [listed, known, last, counts, paused, fresh] = await Promise.all([
    deps.projects(),
    deps.known.read(),
    deps.store.lastIssue(),
    deps.store.counts(),
    deps.paused(),
    deps.store.candidates(addDays(today, -WINDOW_DAYS), today, addDays(today, EVENT_AHEAD_DAYS)),
  ]);
  const picked = pick({
    ...fresh,
    projects: known ? listed.filter((p) => !known.includes(p.id)) : [],
  });
  return {
    ...picked,
    verdict: verdict({
      content: picked.content,
      lastOn: last ? todayInIndia(last.createdAt) : null,
      today,
      readers: counts.reading,
      paused,
    }),
  };
}

/** Sends an issue to those still owed it, up to the day's limit. */
async function deliver(deps: NewsletterDeps, issue: Issue) {
  const now = deps.now();
  // The day in India, from its midnight.
  const today = new Date(`${todayInIndia(now)}T00:00:00+05:30`);
  const left = Math.max(0, DAILY_LIMIT - (await deps.store.triedSince(today)));
  let sent = 0;
  let failed = 0;
  for (const reader of await deps.store.due(issue, today, left)) {
    const lang = isLanguage(reader.language) ? reader.language : 'en';
    try {
      await deps.email(
        reader.email,
        issueEmail(reader.id, issue.content, lang, translatorFor(lang)),
      );
      await deps.store.record(issue.id, reader.id, true, now);
      sent += 1;
    } catch (cause) {
      await deps.store.record(issue.id, reader.id, false, now);
      failed += 1;
      log('error', 'newsletter_failed', {
        subscriber: reader.id.slice(0, 8),
        reason: cause instanceof Error ? cause.message : 'unknown',
      });
    }
  }
  const owed = await deps.store.stillOwed(issue);
  if (!owed) await deps.store.finishIssue(issue.id, now);
  return { sent, failed, owed };
}

export interface NewsletterRun {
  ok: boolean;
  summary: string;
}

const delivered = ({ sent, failed, owed }: { sent: number; failed: number; owed: number }) => ({
  ok: sent > 0 || !failed,
  summary: [
    `Issue sent to ${sent}.`,
    failed ? `${failed} did not go and are tried tomorrow.` : '',
    owed ? `${owed} still to send.` : '',
  ]
    .filter(Boolean)
    .join(' '),
});

/** Run hourly by `data/jobs`. */
export async function runNewsletter(deps: NewsletterDeps): Promise<NewsletterRun> {
  const [last, listed, known, counts] = await Promise.all([
    deps.store.lastIssue(),
    deps.projects(),
    deps.known.read(),
    deps.store.counts(),
  ]);
  // Before anyone reads, and the first time, what is listed is not news.
  if (!known || (!counts.reading && !last)) await deps.known.write(listed.map((p) => p.id));

  if (last && !last.finishedAt) {
    if (await deps.paused()) return { ok: true, summary: 'Paused with an issue part sent.' };
    if (!inSendingHours(deps.now()))
      return { ok: true, summary: 'Waiting for the day to send on.' };
    return delivered(await deliver(deps, last));
  }

  const draft = await nextIssue(deps);
  if (!draft.verdict.send) return { ok: true, summary: draft.verdict.reason };
  if (!inSendingHours(deps.now())) return { ok: true, summary: draft.verdict.reason };

  const issue = await deps.store.createIssue(draft.content, draft.covered, deps.now());
  await deps.known.write([...new Set([...((await deps.known.read()) ?? []), ...draft.projectIds])]);
  return delivered(await deliver(deps, issue));
}
