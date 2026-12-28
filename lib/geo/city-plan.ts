/**
 * How a point on earth lands on the drawing in public/maps/gift-city.svg. The drawing was made with
 * this same straight-line projection, so the two always agree.
 */
export const PLAN_IMAGE = '/maps/gift-city.svg';

/** The drawing's own box, in its units (its viewBox). */
export const PLAN_BOX = { x: -1200, y: -1200, width: 9200, height: 7200 };

export const GIFT_METRO = { lat: 23.15335, lng: 72.68558 };

export interface PlanPoint {
  x: number;
  y: number;
}

export const toPlan = ({ lat, lng }: { lat: number; lng: number }): PlanPoint => ({
  x: 91_941.0138580553 * lng - 6_680_434.066926299,
  y: -100_000 * lat + 2_318_500,
});

export interface PlanPadding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** The part of the drawing that shows every point inside the padding of a box this size. */
export function fitPlan(
  points: PlanPoint[],
  box: { width: number; height: number },
  pad: PlanPadding,
): { scale: number; left: number; top: number } {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  const [y0, y1] = [Math.min(...ys), Math.max(...ys)];
  const w = Math.max(1, box.width - pad.left - pad.right);
  const h = Math.max(1, box.height - pad.top - pad.bottom);
  // One or two buildings would otherwise fill the box with a single street.
  const scale = Math.min(w / Math.max(x1 - x0, 900), h / Math.max(y1 - y0, 700));
  return {
    scale,
    left: (x0 + x1) / 2 - (pad.left + w / 2) / scale,
    top: (y0 + y1) / 2 - (pad.top + h / 2) / scale,
  };
}

/** Moves marks that would overlap apart, each as little as it can, keeping their order. */
export function spread(points: PlanPoint[], apart: number): PlanPoint[] {
  const placed: PlanPoint[] = [];
  for (const home of points) {
    let spot = home;
    for (
      let n = 1;
      n < 28 && placed.some((q) => Math.hypot(q.x - spot.x, q.y - spot.y) < apart);
      n++
    ) {
      const angle = n * 2.4;
      const reach = apart * 0.5 + n * (apart / 9);
      spot = { x: home.x + Math.cos(angle) * reach, y: home.y + Math.sin(angle) * reach };
    }
    placed.push(spot);
  }
  return placed;
}
