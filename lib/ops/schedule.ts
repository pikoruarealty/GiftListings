/** When a job that runs every so often is due again. */
export interface JobState {
  ranAt: string;
  ok: boolean;
  summary: string;
}

/** A job that failed is tried again this soon, whatever its usual interval. */
export const RETRY_HOURS = 2;

/** Twice its interval without a run: the jobs service has probably stopped. */
export function isOverdue(state: JobState | null, everyHours: number, now: Date): boolean {
  return !!state && now.getTime() - Date.parse(state.ranAt) > everyHours * 2 * 3_600_000;
}

export function isDue(state: JobState | null, everyHours: number, now: Date): boolean {
  if (!state) return true;
  const hours = (now.getTime() - Date.parse(state.ranAt)) / 3_600_000;
  if (Number.isNaN(hours)) return true;
  return hours >= (state.ok ? everyHours : Math.min(RETRY_HOURS, everyHours));
}
