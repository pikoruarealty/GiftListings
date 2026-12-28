import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fitPlan, GIFT_METRO, PLAN_BOX, spread, toPlan } from './city-plan';

const pad = { top: 40, right: 20, bottom: 60, left: 20 };

describe('the city drawing', () => {
  it('has the box the code expects', () => {
    const { x, y, width, height } = PLAN_BOX;
    const svg = readFileSync('public/maps/gift-city.svg', 'utf8');
    expect(svg).toContain(`viewBox="${x} ${y} ${width} ${height}"`);
    expect(svg).toContain('OpenStreetMap');
  });

  it('puts the metro station where it is drawn', () => {
    const { x, y } = toPlan(GIFT_METRO);
    expect(x).toBeCloseTo(2351.85, 0);
    expect(y).toBeCloseTo(3165, 0);
  });

  it('fits every point inside the padding', () => {
    const points = [
      { x: 1744, y: 1935 },
      { x: 3800, y: 2941 },
      { x: 2352, y: 3165 },
    ];
    const box = { width: 390, height: 380 };
    const { scale, left, top } = fitPlan(points, box, pad);
    for (const p of points) {
      const at = { x: (p.x - left) * scale, y: (p.y - top) * scale };
      expect(at.x).toBeGreaterThanOrEqual(pad.left - 0.01);
      expect(at.x).toBeLessThanOrEqual(box.width - pad.right + 0.01);
      expect(at.y).toBeGreaterThanOrEqual(pad.top - 0.01);
      expect(at.y).toBeLessThanOrEqual(box.height - pad.bottom + 0.01);
    }
  });

  it('keeps marks apart, and leaves a lone mark where it is', () => {
    const same = Array.from({ length: 5 }, () => ({ x: 100, y: 100 }));
    const out = spread(same, 16);
    expect(out[0]).toEqual({ x: 100, y: 100 });
    for (let i = 0; i < out.length; i++)
      for (let j = i + 1; j < out.length; j++)
        expect(Math.hypot(out[i]!.x - out[j]!.x, out[i]!.y - out[j]!.y)).toBeGreaterThanOrEqual(16);
  });
});
