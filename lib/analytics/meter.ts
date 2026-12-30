/**
 * Counts the time a page is in front of the person and in use. A hidden tab counts nothing, and a
 * page left open untouched stops counting: a phone on a desk must not make anyone look keen.
 */
import { MAX_SECONDS } from './events';

/** Counting stops this long after the last touch, key or scroll. */
export const IDLE_MS = 60_000;

export interface Meter {
  input(now: number): void;
  hide(now: number): void;
  show(now: number): void;
  /** Whole seconds counted since the last call. */
  take(now: number): number;
}

export function createMeter(now: number, visible = true): Meter {
  let total = 0;
  let mark = now;
  let used = now;
  let shown = visible;
  const settle = (t: number) => {
    if (shown) total += Math.max(0, Math.min(t, used + IDLE_MS) - mark);
    mark = t;
  };
  return {
    input(t) {
      settle(t);
      used = t;
    },
    hide(t) {
      settle(t);
      shown = false;
    },
    show(t) {
      settle(t);
      shown = true;
      used = t;
    },
    take(t) {
      settle(t);
      const seconds = Math.floor(total / 1000);
      total -= seconds * 1000;
      return Math.min(seconds, MAX_SECONDS);
    },
  };
}
