/** When a job that runs every so often is due again. */
export interface JobState {
  ranAt: string;
  ok: boolean;
  summary: string;
}

/** A job that failed is tried again this soon, whatever its usual interval. */
export const RETRY_HOURS = 2;

export function isDue(state: JobState | null, everyHours: number, now: Date): boolean {
  if (!state) return true;
  const hours = (now.getTime() - Date.parse(state.ranAt)) / 3_600_000;
  if (Number.isNaN(hours)) return true;
  return hours >= (state.ok ? everyHours : Math.min(RETRY_HOURS, everyHours));
}
