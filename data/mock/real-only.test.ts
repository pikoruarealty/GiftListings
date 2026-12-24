import { describe, expect, it } from 'vitest';
import real from '../real/projects.json';
import { mockCatalog } from './catalog';
import { withoutSamples } from './real-only';

describe('the catalogue without samples', () => {
  it('keeps the real projects and nothing made up', () => {
    const out = withoutSamples(
      mockCatalog,
      real.projects.map((p) => p.id),
    );
    expect(out.projects.map((p) => p.name).sort()).toEqual(real.projects.map((p) => p.name).sort());
    expect(JSON.stringify(out)).not.toMatch(/Aurelia|Meridian|Vantage/);
    expect([out.paymentPlans, out.popularSearches.residential, out.featured]).toEqual([[], [], []]);
    expect(out.configurations.length).toBeGreaterThan(0);
  });
});
