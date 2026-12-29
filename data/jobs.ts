/**
 * What the site keeps up to date by itself. `scripts/scheduler.ts` runs these in their own
 * container, so no timer has to be set up on the server.
 */
import { todayInIndia } from '@/lib/dates';
import { formatDate } from '@/lib/format';
import { isDue, type JobState } from '@/lib/ops/schedule';
import { readSetting, writeSetting } from './db/settings';
import { checkInventory, summaryText } from './inventory/check';
import { dueRegistrations } from './inventory/due';
import { checkIfsca } from './insights/ifsca';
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
  {
    // The insights page's IFSC figures, with IFSCA's own periods (user, 2026-12-29).
    key: 'ifsca',
    label: 'IFSCA key highlights',
    everyHours: 24 * 7,
    run: () => checkIfsca(),
  },
];

const settingKey = (job: Job) => `job:${job.key}`;

export async function jobState(job: Job): Promise<JobState | null> {
  return (await readSetting(settingKey(job))) as JobState | null;
}

/** Runs one and notes how it went, so the admin shows it. `run` is a person's version of it. */
export async function runJob(job: Job, run = job.run, now = () => new Date()) {
  let result: { ok: boolean; summary: string };
  try {
    result = await run();
  } catch (cause) {
    result = { ok: false, summary: cause instanceof Error ? cause.message : 'unknown' };
  }
  await writeSetting(settingKey(job), { ...result, ranAt: now().toISOString() });
  return result;
}

/** Runs what is due, one at a time. One that fails does not stop the rest. */
export async function runDueJobs(jobs: Job[] = JOBS, now = () => new Date()): Promise<string[]> {
  const done: string[] = [];
  for (const job of jobs) {
    if (!isDue(await jobState(job), job.everyHours, now())) continue;
    const result = await runJob(job, job.run, now);
    done.push(`${job.label}: ${result.summary}`);
  }
  return done;
}
