/**
 * What the site keeps up to date by itself. `scripts/scheduler.ts` runs these in their own
 * container, so no timer has to be set up on the server.
 */
import { isDue, type JobState } from '@/lib/ops/schedule';
import { readSetting, writeSetting } from './db/settings';
import { checkInventory, summaryText } from './inventory/check';
import { checkPublished } from './updates/check';

export interface Job {
  key: string;
  label: string;
  everyHours: number;
  /** Throws, or answers `ok: false`, to be tried again soon. */
  run(): Promise<{ ok: boolean; summary: string }>;
}

export const JOBS: Job[] = [
  {
    key: 'units',
    label: 'Units and booking counts',
    everyHours: 24,
    async run() {
      const found = await checkInventory();
      return { ok: found.checked > 0 || !found.failed.length, summary: summaryText(found) };
    },
  },
  {
    // Only drafts: a person publishes each update, because followers are sent it.
    key: 'progress',
    label: 'Construction progress (drafts)',
    everyHours: 24 * 7,
    async run() {
      const { checked, drafts, failed } = await checkPublished();
      return {
        ok: checked > 0 || !failed.length,
        summary: [
          `Checked ${checked} registrations, ${drafts} updates to review.`,
          failed.length ? `Not read: ${failed.join('; ')}` : '',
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
