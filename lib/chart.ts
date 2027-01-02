/** Sums for the site's own graphs. */

const STEPS = [1, 2, 2.5, 5, 10];

/** Round tick values covering `min` to `max`, about `count` steps of them. */
export function niceTicks(min: number, max: number, count = 4, whole = false): number[] {
  const span = max - min || Math.abs(max) || 1;
  const rough = span / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  let step = STEPS.find((s) => s * power >= rough)! * power;
  if (whole) step = Math.max(1, Math.ceil(step));
  const first = Math.floor(min / step);
  const last = Math.max(first + 1, Math.ceil(max / step));
  return Array.from({ length: last - first + 1 }, (_, i) =>
    Number(((first + i) * step).toFixed(6)),
  );
}

const SHORT = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });

/** A figure short enough for an axis: "12K", "1.5L" (lakh, rupees only), "2M". */
export function shortNumber(value: number, lakh: boolean): string {
  if (lakh && value >= 1_00_000) return `${SHORT.format(value / 1_00_000)}L`;
  if (value >= 1_000_000) return `${SHORT.format(value / 1_000_000)}M`;
  if (value >= 1_000) return `${SHORT.format(value / 1_000)}K`;
  return SHORT.format(value);
}
