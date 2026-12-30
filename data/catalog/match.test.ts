import { describe, expect, it } from 'vitest';
import { matchWording } from '@/lib/match/wording';
import { loadMockCatalog, mockCatalog } from '../mock/catalog';
import type { ProjectQuery } from '../types';
import { assess } from './match';
import type { FloorGroupRow } from './rows';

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
          floorFrom: '2',
          floorTo: '2',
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

/** One whole floor of 1,00,000 sq ft, sold as one office, with what its owner said. */
async function plate(floor: Partial<FloorGroupRow> = {}, unit = 100_000) {
  const { catalog, project } = await office();
  return {
    project,
    catalog: {
      ...catalog,
      configurations: [{ ...catalog.configurations[0]!, carpetAreaSqft: unit }],
      floorGroups: [
        {
          ...catalog.floorGroups[0]!,
          floorFrom: '5',
          floorTo: '5',
          unitsPerFloor: 1,
          carpetMinSqft: unit,
          carpetMaxSqft: unit,
          ...floor,
        },
      ],
    },
  };
}

const area = (found: ReturnType<typeof assess>) => {
  const point = found.points[0]!;
  if (point.ask !== 'area') throw new Error('not an area point');
  return point;
};

describe('a part of a whole floor', () => {
  const half = ask({ areaMinSqft: 50_000 });

  it('is suggested as a question for the owner', async () => {
    const { catalog, project } = await plate();
    const found = assess(catalog, project, half);
    expect(found.strict).toBe(true);
    expect(area(found).fit).toMatchObject({
      kind: 'part',
      floorSqft: 100_000,
      basis: 'carpet',
      wantedSqft: 50_000,
    });
    const { fits, differs } = matchWording(found.points);
    expect(fits).toEqual([]);
    expect(differs[0]).toContain('We can ask the owner about part of it');
  });

  it('takes the middle of "about 50,000"', async () => {
    const { catalog, project } = await plate();
    const about = assess(catalog, project, ask({ areaMinSqft: 42_500, areaMaxSqft: 57_500 }));
    expect(area(about).fit).toMatchObject({ kind: 'part', wantedSqft: 50_000 });
  });

  it('is never suggested for one office of many, or when the owner said no', async () => {
    const shared = await plate({ unitsPerFloor: 4, carpetMinSqft: 2000, carpetMaxSqft: 2000 });
    expect(area(assess(shared.catalog, shared.project, half)).fit).toEqual({
      kind: 'larger',
      sqft: 100_000,
    });
    const refused = await plate({ partAnswer: 'refused' });
    expect(area(assess(refused.catalog, refused.project, half)).fit?.kind).toBe('larger');
    expect(matchWording(assess(refused.catalog, refused.project, half).points).differs).toEqual([
      'Smallest space 1,00,000 sq ft, more than you asked',
    ]);
  });

  it('starts at a quarter of the floor, unless the owner named a smallest part', async () => {
    const { catalog, project } = await plate();
    expect(area(assess(catalog, project, ask({ areaMinSqft: 20_000 }))).fit?.kind).toBe('larger');
    const agreed = await plate({ partAnswer: 'agrees', partMinSqft: 60_000 });
    expect(area(assess(agreed.catalog, agreed.project, half)).fit?.kind).toBe('larger');
  });

  it('says what kind of area it is, and does not count another kind as a fit', async () => {
    // Only the floor's super built-up size is known: there is no carpet figure to meet the ask.
    const { catalog, project } = await plate(
      {
        unitKind: 'office',
        unitsPerFloor: 1,
        carpetMinSqft: null,
        carpetMaxSqft: null,
        floorSqft: 100_000,
        floorAreaBasis: 'super_built_up',
      },
      1000,
    );
    const found = assess(catalog, project, half);
    expect(found.strict).toBe(false);
    expect(found.score).toBeGreaterThan(0.5);
    expect(matchWording(found.points).differs[0]).toContain('super built-up');
  });
});

describe('floors and units that add up', () => {
  it('takes whole floors before anything is split', async () => {
    const { catalog, project } = await plate(
      { floorTo: '8', carpetMinSqft: 25_000, carpetMaxSqft: 25_000 },
      25_000,
    );
    expect(area(assess(catalog, project, ask({ areaMinSqft: 50_000 }))).fit).toEqual({
      kind: 'floors',
      floors: 2,
      sqft: 50_000,
    });
  });

  it('counts units on one floor without being asked only for a large space', async () => {
    const { catalog, project } = await office();
    expect(area(assess(catalog, project, ask({ areaMinSqft: 8000 }))).fit).toEqual({
      kind: 'units',
      units: 8,
      sqft: 8000,
    });
    expect(assess(catalog, project, ask({ areaMinSqft: 3000 })).strict).toBe(false);
    const asked = ask({ areaMinSqft: 3000, areaAcrossFloor: true });
    expect(assess(catalog, project, asked).strict).toBe(true);
  });
});

describe('a floor with no unit type of its own', () => {
  it('counts when its use is asked for, and never gets a project past a budget', async () => {
    const { catalog, project } = await plate({ unitKind: 'restaurant' }, 1000);
    const priced = {
      ...catalog,
      configurations: [
        {
          ...catalog.configurations[0]!,
          offerModes: ['buy' as const],
          priceOnRequest: false,
          priceMinInr: 9_00_00_000,
          priceMaxInr: 9_00_00_000,
        },
      ],
    };
    expect(assess(priced, project, ask({ unitKinds: ['restaurant'] })).strict).toBe(true);
    expect(assess(priced, project, ask({ priceMaxInr: 1_00_00_000 })).strict).toBe(false);
  });
});
