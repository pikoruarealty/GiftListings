/**
 * What the site keeps up to date by itself. `scripts/scheduler.ts` runs these in their own
 * container, so no timer has to be set up on the server.
 */
import { runArticles } from './articles/draft';
import { todayInIndia } from '@/lib/dates';
import { formatDate } from '@/lib/format';
import { isDue, type JobState } from '@/lib/ops/schedule';
import { readSetting, writeSetting } from './db/settings';
import { checkInventory, summaryText } from './inventory/check';
import { dueRegistrations } from './inventory/due';
import { newsOk, readNews, reportLine } from './news/read';
import { createNewsletterDeps } from './newsletter';
import { runNewsletter } from './newsletter/service';
import { emailAccount } from '@/lib/alerts/config';
import { checkDeps, checkPublished } from './updates/check';

export interface Job {
  key: string;
  label: string;
  everyHours: number;
  /** Throws, or answers `ok: false`, to be tried again soon. */
  run(): Promise<{ ok: boolean; summary: string }>;
}

export const JOBS: Job[] = [
  {
    // Twice a week at most one draft, and only when there is something new. A person publishes.
    key: 'articles',
    label: 'Article drafts',
    everyHours: 84,
    run: () => runArticles(),
  },
  {
    // Government headlines go live by themselves; the rest, and events, wait in the admin.
    key: 'news',
    label: 'News, rules and events about GIFT City',
    everyHours: 1,
    async run() {
      const report = await readNews();
      return { ok: newsOk(report), summary: reportLine(report) };
    },
  },
  {
    // Decides for itself whether an issue is due (`lib/newsletter/rules`) and sends it by day.
    key: 'newsletter',
    label: 'Newsletter',
    everyHours: 1,
    run: async () =>
      process.env.NODE_ENV === 'production' && !emailAccount()
        ? { ok: true, summary: 'Email is not set up: nothing sent.' }
        : runNewsletter(createNewsletterDeps()),
  },
  {
    // Looks every day, but reads only the registrations whose next look has come
    // (`lib/rera/filing-schedule`). Progress only drafts: a person publishes each update.
    key: 'gujrera',
    label: 'GujRERA returns: units, bookings and construction progress',
    everyHours: 24,
    async run() {
      const { due, nextOn } = await dueRegistrations(todayInIndia());
      if (!due.size) {
        const next = nextOn ? ` Next look on ${formatDate(nextOn)}.` : '';
        return { ok: true, summary: `Nothing due.${next}` };
      }
      const units = await checkInventory({ only: due });
      const progress = await checkPublished(undefined, checkDeps(), due);
      return {
        ok:
          (units.checked > 0 || !units.failed.length) &&
          (progress.checked > 0 || !progress.failed.length),
        summary: [
          summaryText(units),
          `${progress.drafts} updates to review.`,
          progress.failed.length ? `Progress not read: ${progress.failed.join('; ')}` : '',
        ]
          .filter(Boolean)
          .join(' '),
      };
    },
  },
];

const settingKey = (job: Job) => `job:${job.key}`;

export async function jobState(job: Job): Promise<JobState | null> {
  return (await readSetting(settingKey(job))) as JobState | null;
}

/** Runs what is due, one at a time. One that fails does not stop the rest. */
export async function runDueJobs(jobs: Job[] = JOBS, now = () => new Date()): Promise<string[]> {
  const done: string[] = [];
  for (const job of jobs) {
    if (!isDue(await jobState(job), job.everyHours, now())) continue;
    let result: { ok: boolean; summary: string };
    try {
      result = await job.run();
    } catch (cause) {
      result = { ok: false, summary: cause instanceof Error ? cause.message : 'unknown' };
    }
    await writeSetting(settingKey(job), { ...result, ranAt: now().toISOString() });
    done.push(`${job.label}: ${result.summary}`);
  }
  return done;
}
