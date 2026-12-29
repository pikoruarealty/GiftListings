/** What the admin's "GujRERA units" screen shows. Server only, after `requireAdmin`. */
import 'server-only';
import { todayInIndia } from '@/lib/dates';
import { isOverdue, type JobState } from '@/lib/ops/schedule';
import { filingState } from '@/lib/rera/filing-schedule';
import { allUnitReadings, inventoryRegistrations } from '../db/inventory';
import { JOBS, jobState } from '../jobs';

export interface AdminUnitReading {
  id: string;
  project: string;
  /** "A1C/130225" and the like would mean nothing: the code is what people quote. */
  code: string;
  published: boolean;
  filedOn: string | null;
  units: number | null;
  booked: number | null;
  checkedAt: string | null;
  /** Set when the quarter's return is not in: still looked for, or silent for over a year. */
  missing: 'awaited' | 'stopped' | null;
  /** Why a newer filing is waiting, and what it says. */
  held: { reasons: string[]; filedOn: string; units: number; booked: number } | null;
}

export interface AdminJob {
  label: string;
  state: JobState | null;
  /** Not run for twice its interval: the jobs service has probably stopped. */
  overdue: boolean;
}

/** How the named jobs last went. */
export async function adminJobs(...keys: string[]): Promise<AdminJob[]> {
  return Promise.all(
    JOBS.filter((job) => keys.includes(job.key)).map(async (job) => {
      const state = await jobState(job);
      return { label: job.label, state, overdue: isOverdue(state, job.everyHours, new Date()) };
    }),
  );
}

export async function unitsForAdmin(): Promise<{ readings: AdminUnitReading[]; jobs: AdminJob[] }> {
  const [registrations, readings, jobs] = await Promise.all([
    inventoryRegistrations(),
    allUnitReadings(),
    adminJobs('gujrera'),
  ]);
  const by = new Map(readings.map((r) => [r.registrationNo, r]));
  return {
    jobs,
    readings: registrations.map((r) => {
      const read = by.get(r.registrationNo);
      // A reading that was only ever held has no units to show.
      const has = !!read?.unitCount;
      const state =
        has &&
        filingState(
          { ...read, checkedOn: todayInIndia(read.checkedAt), complete: true },
          todayInIndia(),
        );
      return {
        id: r.registrationNo,
        project: r.name,
        code: r.registrationNo.split('/')[5] ?? r.registrationNo,
        published: r.publishStatus === 'published',
        filedOn: has ? read.filedOn : null,
        units: has ? read.unitCount : null,
        booked: has ? read.bookedCount : null,
        checkedAt: read?.checkedAt.toISOString() ?? null,
        missing: state === 'awaited' || state === 'stopped' ? state : null,
        held: read?.held ?? null,
      };
    }),
  };
}
