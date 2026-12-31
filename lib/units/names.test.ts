import { describe, expect, it } from 'vitest';
import { asHome, bedsIn, homeName, planFor, unnamed, type Listed, type Plan } from './names';

const plan = (areaSqft: number, bedrooms: number, more: Partial<Plan> = {}): Plan => ({
  label: `Type ${bedrooms}`,
  unitKind: 'apartment',
  bedrooms,
  areaSqft,
  areaMaxSqft: null,
  areaBasis: 'carpet',
  page: 1,
  ...more,
});
const home = (carpetAreaSqft: number, balcony?: number): Listed => ({
  id: String(carpetAreaSqft),
  unitKind: 'apartment',
  carpetAreaSqft,
  carpetAreaMaxSqft: null,
  ...(balcony
    ? {
        reraArea: {
          balconyMinSqft: balcony,
          balconyMaxSqft: balcony,
          totalMinSqft: carpetAreaSqft + balcony,
          totalMaxSqft: carpetAreaSqft + balcony,
        },
      }
    : {}),
});

describe('homeName', () => {
  it('names a home by its bedrooms, and says duplex or penthouse', () => {
    expect(homeName({ unitKind: 'apartment', bedrooms: 3 })).toBe('3 BHK');
    expect(homeName({ unitKind: 'apartment', bedrooms: 4, duplex: true })).toBe('4 BHK Duplex');
    expect(homeName({ unitKind: 'penthouse', bedrooms: null })).toBe('Penthouse');
    expect(homeName({ unitKind: 'apartment', bedrooms: null })).toBeNull();
  });
});

describe('unnamed', () => {
  it('takes size names and a developer’s type letters, not a real name', () => {
    expect(['1156 sq ft home', 'Type F', 'type A2', '3 BHK', 'Penthouse'].map(unnamed)).toEqual([
      true,
      true,
      true,
      false,
      false,
    ]);
  });
});

describe('planFor', () => {
  it('takes the closest carpet, the same plan for several filed sizes', () => {
    const plans = [plan(745, 1), plan(1270, 2)];
    for (const size of [742, 748, 755]) {
      expect(planFor(home(size), plans)).toMatchObject({
        name: '1 BHK',
        on: 'carpet',
        doubtful: false,
      });
    }
  });

  it('matches a brochure that prints carpet and balcony as one figure', () => {
    expect(planFor(home(1156, 104), [plan(1262, 3)])).toMatchObject({
      name: '3 BHK',
      on: 'total',
      doubtful: false,
    });
  });

  it('only suggests where the balconies agree and the carpet is near', () => {
    // Sobha Elysia's Type J: 1,226 carpet and 104 balcony against 1,156 and 104 filed.
    const plans = [plan(1226, 3, { balconySqft: 104 })];
    expect(planFor(home(1156, 104), plans)).toMatchObject({ on: 'balcony', doubtful: true });
    // 986 has the same balcony and is another home altogether.
    expect(planFor(home(986, 103), plans)).toBeNull();
  });

  it('doubts a carpet match whose balcony disagrees, and prefers one that agrees', () => {
    // Sobha Elysia's 1,513 (114 balcony) against Type D's 1,489 with 109.
    const near = plan(1489, 4, { balconySqft: 109 });
    expect(planFor(home(1513, 114), [near])).toMatchObject({ on: 'carpet', doubtful: true });
    const agreeing = plan(1530, 3, { balconySqft: 114 });
    expect(planFor(home(1513, 114), [near, agreeing])).toMatchObject({
      name: '3 BHK',
      doubtful: false,
    });
  });

  it('leaves it to a person when two plans that close would name it differently', () => {
    expect(planFor(home(1000), [plan(1002, 2), plan(1004, 3)])?.doubtful).toBe(true);
  });

  it('says nothing for offices or for a plan without bedrooms', () => {
    expect(planFor({ ...home(1000), unitKind: 'office' }, [plan(1000, 2)])).toBeNull();
    expect(planFor(home(1000), [plan(1000, 0)])).toBeNull();
  });
});

describe('half bedrooms and studios', () => {
  it('names a home from the bedrooms, or from what its plan is called', () => {
    expect(homeName({ unitKind: 'apartment', bedrooms: 1.5 })).toBe('1.5 BHK');
    expect(homeName({ unitKind: 'apartment', bedrooms: null, label: '2.5 BHK Type A' })).toBe(
      '2.5 BHK',
    );
    expect(homeName({ unitKind: 'apartment', bedrooms: null, label: 'Studio B' })).toBe('Studio');
    expect(homeName({ unitKind: 'apartment', bedrooms: null, label: 'Type C1' })).toBeNull();
  });

  it('reads no count from a name that states several', () => {
    expect(bedsIn('1.5 BHK Type C1')).toBe(1.5);
    expect(['3 & 4 BHK', '2/3 BHK', '1, 2 BHK', 'Type F'].map(bedsIn)).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });
});

describe('asHome', () => {
  const row = (label: string, bedrooms: number | null = null) =>
    asHome({ unitKind: 'apartment' as const, label, bedrooms });

  it('never leaves a size as a home’s name', () => {
    expect(row('626 sq ft home')).toEqual({
      unitKind: 'apartment',
      label: 'Apartment',
      bedrooms: null,
    });
    expect(row('626 sq ft home', 2).label).toBe('2 BHK');
    expect(row('Apartment', 3).label).toBe('3 BHK');
  });

  it('keeps a whole count beside a half name', () => {
    expect(row('1.5 BHK Type C1')).toEqual({
      unitKind: 'apartment',
      label: '1.5 BHK Type C1',
      bedrooms: 1,
    });
    expect(row('Type C1', 1.5)).toEqual({ unitKind: 'apartment', label: '1.5 BHK', bedrooms: 1 });
  });

  it('leaves shops and offices alone', () => {
    const office = { unitKind: 'office' as const, label: 'Office', bedrooms: null };
    expect(asHome(office)).toBe(office);
  });
});

describe('a penthouse', () => {
  it('keeps the word when its bedrooms are filled in', () => {
    const row = { unitKind: 'apartment' as const, label: 'Penthouse', bedrooms: 4 };
    expect(asHome(row).label).toBe('Penthouse');
  });
});
