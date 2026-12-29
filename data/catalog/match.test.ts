import { describe, expect, it } from 'vitest';
import { loadMockCatalog, mockCatalog } from '../mock/catalog';
import type { ProjectQuery } from '../types';
import { assess } from './match';

/** One office building: units of 1,000 sq ft, ten to a floor. */
async function office(fitOut?: string) {
  const c = await loadMockCatalog();
  const unit = mockCatalog.configurations.find((u) => u.unitKind === 'office')!;
  const project = c.projects.find((p) => p.id === unit.projectId)!;
  return {
    catalog: {
      ...c,
      configurations: [{ ...unit, carpetAreaSqft: 1000, carpetAreaMaxSqft: null }],
      floorGroups: [
        {
          ...mockCatalog.floorGroups[0]!,
          projectId: project.id,
          unitKind: 'office' as const,
          unitsPerFloor: 10,
          carpetMinSqft: 1000,
          carpetMaxSqft: 1200,
        },
      ],
    },
    project: { ...project, facts: (fitOut ? { fit_out: fitOut } : {}) as Record<string, string> },
  };
}

const ask = (query: Partial<ProjectQuery>): ProjectQuery => ({ mode: 'commercial', ...query });

describe('a large space', () => {
  it('is met by a floor of units only when several units will do', async () => {
    const { catalog, project } = await office();
    expect(assess(catalog, project, ask({ areaMinSqft: 8000 })).strict).toBe(false);

    const together = assess(catalog, project, ask({ areaMinSqft: 8000, areaAcrossFloor: true }));
    expect(together.strict).toBe(true);
    // At the smallest units, so the floor is never overstated.
    expect(together.points[0]).toMatchObject({ floorSqft: 10000, acrossFloor: true });
  });

  it('ranks a nearer miss higher', async () => {
    const { catalog, project } = await office();
    const near = assess(catalog, project, ask({ areaMinSqft: 2000 }));
    const far = assess(catalog, project, ask({ areaMinSqft: 50000 }));
    expect(near.score).toBeGreaterThan(far.score);
    expect(far.score).toBeGreaterThan(0);
  });

  it('does not guess a handover condition', async () => {
    const stated = await office('Warm shell');
    const silent = await office();
    const query = ask({ handover: 'warm' });
    expect(assess(stated.catalog, stated.project, query).strict).toBe(true);
    expect(assess(silent.catalog, silent.project, query).points[0]).toMatchObject({ met: null });
  });
});
