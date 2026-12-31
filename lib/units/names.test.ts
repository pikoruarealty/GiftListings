import { describe, expect, it } from 'vitest';
import {
  asHome,
  bedsIn,
  homeName,
  isBareName,
  matchByPositions,
  planFor,
  unnamed,
  type Listed,
  type Plan,
} from './names';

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

// Reva: its key plans number positions on a floor, by tower. Sizes and positions as GujRERA files
// them; plans as its brochure was read.
describe('a key plan that numbers positions', () => {
  const marked = (label: string, sba: number, beds: number, flats: string, more = {}) =>
    saleable(label, sba, beds, { flats: flats.split(' '), ...more });
  const plans = [
    marked('1 BHK | STUDIO', 822, 1, 'A-7 A-8 B-7 B-8'),
    marked('2 BHK | TYPE-1', 1462, 2, 'A-3 A-4 B-3 B-4'),
    marked('2 BHK | TYPE-2', 1426, 2, 'A-1 B-6'),
    marked('2 BHK | TYPE-3', 1384, 2, 'A-6'),
    marked('2 BHK - TYPE-4', 1177, 2, 'B-1'),
    marked('2.5 BHK', 1615, 2.5, 'A-7 B-7'),
    marked('3 BHK | TYPE-1', 1944, 3, 'A-5'),
    marked('3 BHK | TYPE-2', 1914, 3, 'A-2 B-2'),
    marked('3 BHK | TYPE-3', 2075, 3, 'B-5'),
    marked('4.5 BHK-DUPLEX', 3641, 4.5, 'A-2 A-5 B-2 B-5', { duplex: true }),
  ];
  /** A filed size and the flats of it, two floors of each position. */
  const at = (carpet: number, positions: string): Listed => ({
    ...home(carpet),
    flats: positions.split(' ').flatMap((p) => {
      const [block, n] = p.split('-') as [string, string];
      return [`${block}-50${n}`, `${block}-120${n}`];
    }),
  });
  const types = [
    at(363, 'A-8 B-7'),
    at(366, 'A-7 B-8'),
    at(527, 'B-1'),
    at(599, 'A-6'),
    at(623, 'A-1 B-6'),
    at(646, 'A-3 A-4 B-3 B-4'),
    at(741, 'A-7 B-7'),
    at(881, 'A-2 B-2'),
    at(895, 'A-5 B-5'),
    at(1597, 'A-2 B-2'),
    at(1606, 'A-5'),
    at(1612, 'B-5'),
  ];

  it('pairs sizes and plans in order where a position holds two of each', () => {
    const found = matchByPositions(types, plans);
    expect(types.map((t) => found.get(t.id)?.name)).toEqual([
      '1 BHK',
      '1 BHK',
      '2 BHK',
      '2 BHK',
      '2 BHK',
      '2 BHK',
      '2.5 BHK',
      '3 BHK',
      '3 BHK',
      '4.5 BHK Duplex',
      '4.5 BHK Duplex',
      '4.5 BHK Duplex',
    ]);
    expect([...found.values()].every((m) => !m.doubtful)).toBe(true);
  });

  it('names nothing at a position with more sizes than plans', () => {
    const only = plans.filter((p) => p.label.startsWith('4.5'));
    expect(matchByPositions(types, only).size).toBe(0);
  });

  it('knows a bare configuration from a person’s own words', () => {
    expect(['4.5 BHK Duplex', '3 BHK', 'Studio'].map(isBareName)).toEqual([true, true, true]);
    expect(['3 BHK Type A', 'Sky Villa'].map(isBareName)).toEqual([false, false]);
  });
});

// Sobha Avalon: its area table gives a carpet range for each kind of home.
describe('a brochure that gives carpet ranges', () => {
  const range = (bedrooms: number, low: number, high: number) =>
    plan(low, bedrooms, { label: `${bedrooms} BHK Apartment`, areaMaxSqft: high });
  const table = [range(1, 406, 430), range(1.5, 516, 610), range(2, 646, 832)];

  it('names a size anywhere inside a range', () => {
    expect(planFor(home(430), table)).toMatchObject({ name: '1 BHK', doubtful: false });
    expect(planFor(home(576), table)).toMatchObject({ name: '1.5 BHK', doubtful: false });
    expect(planFor(home(1218), [...table, plan(1253, 3)])).toBeNull();
  });

  it('leaves a size that a range and a plan would name differently', () => {
    expect(planFor(home(750), [...table, plan(750, 3)])).toMatchObject({ doubtful: true });
  });
});
