/** Shared by the admin Analytics screens, the sentences built for them and lead tiers. */

export const percent = (part: number, whole: number): string =>
  whole === 0 ? '–' : `${Math.round((part / whole) * 100)}%`;

export const duration = (seconds: number | null): string => {
  if (seconds === null) return '–';
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes}m ${String(seconds % 60).padStart(2, '0')}s`;
};

export const median = (values: number[]): number | null => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return Math.round(sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2);
};

const IST_MS = (5 * 60 + 30) * 60_000;
/** The same moment on India's clock, to be read with the UTC getters. */
export const inIndia = (at: Date): Date => new Date(at.getTime() + IST_MS);
/** The Indian calendar day (YYYY-MM-DD) a moment falls on. */
export const indiaDay = (at: Date): string => inIndia(at).toISOString().slice(0, 10);
