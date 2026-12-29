import { describe, expect, it } from 'vitest';
import { isDue, isOverdue } from './schedule';

const now = new Date('2026-12-29T12:00:00Z');
const ran = (hoursAgo: number, ok = true) => ({
  ranAt: new Date(now.getTime() - hoursAgo * 3_600_000).toISOString(),
  ok,
  summary: '',
});

describe('isDue', () => {
  it('runs what has never run', () => {
    expect(isDue(null, 24, now)).toBe(true);
  });

  it('waits for the interval', () => {
    expect(isDue(ran(23), 24, now)).toBe(false);
    expect(isDue(ran(24), 24, now)).toBe(true);
  });

  it('tries a failed job again soon', () => {
    expect(isDue(ran(1, false), 24, now)).toBe(false);
    expect(isDue(ran(2, false), 24, now)).toBe(true);
  });
});

describe('isOverdue', () => {
  it('says so only after two intervals with no run', () => {
    expect(isOverdue(ran(47), 24, now)).toBe(false);
    expect(isOverdue(ran(49), 24, now)).toBe(true);
    expect(isOverdue(null, 24, now)).toBe(false);
  });
});
