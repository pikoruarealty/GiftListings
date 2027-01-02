import { describe, expect, it } from 'vitest';
import { niceTicks, shortNumber, smoothPath } from './chart';

describe('niceTicks', () => {
  it('covers the range with round steps', () => {
    expect(niceTicks(0, 23_400)).toEqual([0, 10_000, 20_000, 30_000]);
    expect(niceTicks(420, 1730)).toEqual([0, 500, 1000, 1500, 2000]);
  });

  it('keeps counts whole, and copes with a single value', () => {
    expect(niceTicks(0, 2, 4, true)).toEqual([0, 1, 2]);
    expect(niceTicks(0, 0)).toEqual([0, 0.25]);
  });
});

describe('shortNumber', () => {
  it('shortens thousands, lakhs and millions', () => {
    expect([900, 12_500, 150_000].map((n) => shortNumber(n, true))).toEqual([
      '900',
      '12.5K',
      '1.5L',
    ]);
    expect(shortNumber(2_000_000, false)).toBe('2M');
  });
});

describe('smoothPath', () => {
  it('goes through every point without overshooting a pair it joins', () => {
    const points: [number, number][] = [
      [0, 10],
      [30, 50],
      [60, 48],
      [90, 48],
    ];
    const curves = smoothPath(points).split('C').slice(1);
    curves.forEach((curve, i) => {
      const [first, second, end] = curve.split(' ').map((pair) => pair.split(',').map(Number));
      const [low, high] = [points[i]![1], points[i + 1]![1]].sort((a, b) => a - b);
      for (const y of [first![1]!, second![1]!]) {
        expect(y).toBeGreaterThanOrEqual(low!);
        expect(y).toBeLessThanOrEqual(high!);
      }
      expect(end).toEqual(points[i + 1]);
    });
  });
});
