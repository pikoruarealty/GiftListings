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

/** A brochure's saleable figure: no area kind, no balcony. */
const saleable = (label: string, areaSqft: number, bedrooms: number, more: Partial<Plan> = {}) =>
  plan(areaSqft, bedrooms, { label, areaBasis: 'not_stated', ...more });
/** Filed sizes of one carpet area with the balconies GujRERA gives them. */
const filed = (carpet: number, min: number, max = min): Listed => ({
  ...home(carpet),
  reraArea: {
    balconyMinSqft: min - carpet,
    balconyMaxSqft: max - carpet,
    totalMinSqft: min,
    totalMaxSqft: max,
  },
});

// Shivalik Skyview: filed sizes from GujRERA, figures as its brochure prints them on pages 12 to 20.
describe('a brochure that prints RERA carpet, balcony and wash', () => {
  const printed = (label: string, sba: number, rera: number, beds: number, penthouse = false) =>
    saleable(label, sba, beds, {
      reraSqft: rera,
      unitKind: penthouse ? 'penthouse' : 'apartment',
    });
  const plans = [
    printed('2BHK - Type 01', 1582, 870, 2),
    printed('2BHK - Type 02', 1506, 828, 2),
    printed('2BHK - Type 03', 1591, 875, 2),
    printed('2BHK - Type 04', 1600, 880, 2),
    printed('3BHK - Type 01', 2671, 1469, 3),
    printed('3BHK - Type 02', 2686, 1477, 3),
    printed('3 BHK Penthouse', 2771, 1524, 3, true),
    printed('3 BHK Penthouse', 4329, 1572, 3, true),
    printed('3 BHK Penthouse', 2877, 1583, 3, true),
    printed('3 BHK Penthouse', 2957, 1626, 3, true),
    printed('4 BHK Penthouse', 4329, 2381, 4, true),
    printed('4 BHK Penthouse', 4557, 2507, 4, true),
  ];

  it('names all eleven filed sizes, each to the square foot', () => {
    const types = [
      filed(742, 828, 871),
      filed(748, 875),
      filed(755, 880),
      filed(1264, 1477),
      filed(1272, 1470),
      filed(1431, 1524),
      filed(1444, 1573),
      filed(1456, 1583),
      filed(1501, 1626),
      filed(2222, 2381),
      filed(2303, 2507),
    ];
    const found = types.map((t) => planFor(t, plans));
    expect(found.map((m) => m?.name)).toEqual([
      '2 BHK',
      '2 BHK',
      '2 BHK',
      '3 BHK',
      '3 BHK',
      '3 BHK Penthouse',
      '3 BHK Penthouse',
      '3 BHK Penthouse',
      '3 BHK Penthouse',
      '4 BHK Penthouse',
      '4 BHK Penthouse',
    ]);
    expect(found.every((m) => m?.on === 'rera' && !m.doubtful)).toBe(true);
  });

  it('leaves a saleable figure that only happens to be close for a person', () => {
    const older = [saleable('2BHK - Type 01', 1582, 2)];
    expect(planFor(home(1444, 129), older)).toMatchObject({ on: 'total', doubtful: true });
  });
});

describe('studios', () => {
  it('calls a studio a studio, and takes a figure that is the carpet itself', () => {
    const prana = [saleable('Ember Studio', 356, 1), saleable('Flex Studio', 468, 1)];
    expect(planFor(home(356), prana)).toMatchObject({
      name: 'Studio',
      on: 'exact',
      doubtful: false,
    });
    expect(asHome({ unitKind: 'apartment' as const, label: 'Studio', bedrooms: 1 }).bedrooms).toBe(
      null,
    );
  });
});

// Reva: its key plans number positions on a floor, by tower; GujRERA's flats end in them.
describe('a key plan that numbers positions', () => {
  const marked = (label: string, beds: number, flats: string[]) =>
    saleable(label, 1400, beds, { flats });
  const plans = [
    marked('2 BHK | TYPE-1', 2, ['A-3', 'A-4', 'B-3', 'B-4']),
    marked('2.5 BHK', 2.5, ['A-7', 'B-7']),
  ];
  const at = (carpet: number, flats: string[]): Listed => ({ ...home(carpet), flats });

  it('names a size whose every flat stands on a marked position', () => {
    const type = at(646, ['A-503', 'A-504', 'B-1203', 'B-1204']);
    expect(planFor(type, plans)).toMatchObject({ name: '2 BHK', on: 'flats', doubtful: false });
  });

  it('leaves a size with a flat elsewhere', () => {
    expect(planFor(at(366, ['A-507', 'B-508']), plans)).toBeNull();
  });
});
