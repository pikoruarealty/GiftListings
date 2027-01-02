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

/**
 * An SVG path through the points (left to right), curved so that it never rises above or dips below
 * the two points it joins: a smooth line must not suggest a figure nobody filed (Fritsch-Carlson).
 */
export function smoothPath(points: [number, number][]): string {
  if (!points.length) return '';
  const wide = points.slice(1).map(([x], i) => x - points[i]![0]);
  const slope = points.slice(1).map(([, y], i) => (y - points[i]![1]) / wide[i]!);
  const tangent = points.map((_, i) => {
    const before = slope[i - 1];
    const after = slope[i];
    if (before === undefined || after === undefined) return before ?? after ?? 0;
    // Flat at a peak or a trough.
    if (before * after <= 0) return 0;
    const a = 2 * wide[i]! + wide[i - 1]!;
    const b = wide[i]! + 2 * wide[i - 1]!;
    return (a + b) / (a / before + b / after);
  });
  const at = (n: number) => Number(n.toFixed(2));
  return points.slice(1).reduce(
    (path, [x, y], i) => {
      const [fromX, fromY] = points[i]!;
      const third = wide[i]! / 3;
      return `${path}C${at(fromX + third)},${at(fromY + tangent[i]! * third)} ${at(x - third)},${at(y - tangent[i + 1]! * third)} ${at(x)},${at(y)}`;
    },
    `M${at(points[0]![0])},${at(points[0]![1])}`,
  );
}
