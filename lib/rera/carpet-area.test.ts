import { describe, expect, it } from 'vitest';
import {
  sizeOrderProblems,
  blockNamedIn,
  blocksNamedIn,
  blockOfFlat,
  compareCarpetAreas,
  flatsInRanges,
  homesCovered,
  floorsNamedIn,
  groupCarpetAreas,
  groupSqft,
  groupExclusiveSqft,
  roomsTotalSqft,
  roomsTotalsAsCarpet,
  roomCountProblem,
} from './carpet-area';
import type { RegulatorCarpetGroup } from './types';

describe('Shilp Residency and Treetop against RERA (2026-11-02)', () => {
  const group = (block: string, carpetAreaSqm: number, flats: string[]): RegulatorCarpetGroup => ({
    block,
    carpetAreaSqm,
    flatCount: flats.length,
    firstFlat: flats[0],
    lastFlat: flats[flats.length - 1],
    flats,
  });
  const room = (lengthFt: number, widthFt: number) => ({
    name: 'ROOM',
    lengthFt,
    widthFt,
  });
  const row = (
    groups: RegulatorCarpetGroup[],
    unitNumbers: string,
    rooms: { name: string; lengthFt: number; widthFt: number }[] = [],
    variantName = '3 BHK unit plan, Blocks F – 203 & 204, G, H, I – 201 & 204',
  ) =>
    compareCarpetAreas(groups, [{ variantName, unitNumbers, areas: [], dimensions: { rooms } }])
      .rows[0];

  it('finds homes that print their block in blocks the name does not manage to say', () => {
    const found = row(
      [group('F', 90.7, ['F-203', 'F-204']), group('G', 90.7, ['G-201', 'G-204'])],
      'F-203, F-204, G-201, G-204',
    );
    expect(found.registeredHomes).toBe(4);
    expect(found.groupLabel).toBe('4 registered homes');
  });

  it('calls figures under a square foot apart one figure, not 976 to 976', () => {
    const found = row([group('F', 90.66, ['F-204']), group('G', 90.7, ['G-201'])], 'F-204, G-201');
    expect(found.reraMaxSqft).toBeNull();
  });

  it('names the homes behind a range, so one that does not belong shows', () => {
    const found = row(
      [
        group('F', 92.08, ['F-1401']),
        group('F', 120.91, ['F-1402']),
        group('G', 120.91, ['G-1401', 'G-1402']),
      ],
      'F-1401, F-1402, G-1401, G-1402',
    );
    expect(found.reraMaxSqft).not.toBeNull();
    expect(found.note).toMatch(/991\.14 sq ft: F-1401;/);
    expect(found.note).toMatch(/1,301\.46 sq ft: 3 homes/);
  });

  it("measures rooms against a range's nearer end, none inside it", () => {
    const groups = [group('F', 92.08, ['F-1401']), group('F', 120.91, ['F-1402'])];
    const over = row(groups, 'F-1401, F-1402', [room(40, 35.4)]);
    expect(over.roomsGap).toBeCloseTo(1416 / 1301.46 - 1, 2);
    expect(over.roomsGap).toBeLessThan(0.1);
    expect(over.roomsGapFlagged).toBe(false);
    const inside = row(groups, 'F-1401, F-1402', [room(40, 30)]);
    expect(inside.roomsGap).toBe(0);
  });

  it('says a saved range is held, and offers nothing more', () => {
    const groups = [group('C', 104.08, ['C-204']), group('A', 104.28, ['A-201'])];
    const variants = [
      {
        variantName: '3 BHK',
        unitNumbers: 'A-201, C-204',
        areas: [],
        dimensions: { rooms: [] },
      },
    ];
    const first = compareCarpetAreas(groups, variants);
    expect(first.rows[0].currentSqft).toBeNull();
    const saved = compareCarpetAreas(groups, first.proposedVariants).rows[0];
    expect(saved.currentSqft).toBeCloseTo(1120.31, 1);
    expect(saved.currentMaxSqft).toBeCloseTo(1122.46, 1);
    expect(saved.status).toBe('same');
    expect(compareCarpetAreas(groups, first.proposedVariants).proposedVariants).toBeNull();
  });

  it("does not raise an alarm over rooms a person cannot settle (Treetop's +20%)", () => {
    const groups = [group('A', 196.41, ['A-301'])]; // 2,114 sq ft
    const over = row(groups, 'A-301', [room(50, 50.8)]); // 2,540
    expect(over.roomsGap).toBeGreaterThan(0.1);
    expect(over.roomsGapFlagged).toBe(false);
  });
});

describe('homes at the top by another name (Aristo Aayam, owner 2026-11-05)', () => {
  const SQM = 10.7639;
  const group = (sqft: number, balcony: number, flats: string[]): RegulatorCarpetGroup => ({
    block: 'A',
    carpetAreaSqm: Math.round((sqft / SQM) * 100) / 100,
    exclusiveAreaMinSqm: Math.round((balcony / SQM) * 100) / 100,
    exclusiveAreaMaxSqm: Math.round((balcony / SQM) * 100) / 100,
    flatCount: flats.length,
    firstFlat: flats[0],
    lastFlat: flats[flats.length - 1],
    flats,
  });
  const GROUPS = [
    group(2539, 254, ['A-101', 'A-301', 'A-1701']),
    group(2542, 254, ['A-102', 'A-302', 'A-1702']),
    group(3394, 309, ['A-103', 'A-2102']),
    group(5489, 691, ['A-2101']),
    group(5954, 240, ['A-1901']),
  ];
  const space = (name: string, lengthFt: number, widthFt: number) => ({
    name,
    lengthFt,
    widthFt,
  });
  const rooms = [space('Rooms', 4533.4, 1)];
  const balconies = [
    space('Balcony', 22.5, 8),
    space('Deck', 7.5, 22.5),
    space('Terrace', 20, 22.5),
  ];
  const offered = (variantName: string, roomList = rooms) => {
    const { rows } = compareCarpetAreas(GROUPS, [
      { variantName: 'Type - A', areas: [{ basis: 'carpet', areaSqft: 2539 }] },
      { variantName, dimensions: { rooms: roomList, balconies } },
    ]);
    return rows[1];
  };

  it.each(['Skyvilla-2', 'Sky Villa 2', 'SKY-VILLA', 'Sky 2', 'Sky Home'])(
    'offers %s the figure RERA gives only to the top floor',
    (name) => {
      expect(Math.round(offered(name).reraSqft ?? 0)).toBe(5489);
    },
  );

  it('tries a top-floor figure before saying nothing fits, whatever the name, and says so', () => {
    const row = offered('Grand Residence 2');
    expect(Math.round(row.reraSqft ?? 0)).toBe(5489);
    expect(row.note).toMatch(/only to the top floor/);
  });

  it('does not take a building or project named Sky for a top-floor home', () => {
    // Plain rooms that fit a typical figure stay with it, for each name.
    const typicalRooms = [space('Rooms', 3100, 1)];
    for (const name of ['Sky Tower - 3 BHK', 'Sky 100 - 3 BHK', 'Skyline 3 BHK']) {
      const { rows } = compareCarpetAreas(GROUPS, [
        { variantName: name, dimensions: { rooms: typicalRooms } },
      ]);
      expect(Math.round(rows[0].reraSqft ?? 0)).toBe(3394);
    }
  });

  it('names the balconies, not the rooms, when they rule out every figure', () => {
    const { rows } = compareCarpetAreas(
      [GROUPS[0], GROUPS[2], GROUPS[4]],
      [{ variantName: 'Grand Residence', dimensions: { rooms, balconies } }],
    );
    expect(rows[0].reraSqft).toBeNull();
    expect(rows[0].note).toMatch(/balconies and terraces measured \(799 sq ft\)/);
    expect(rows[0].note).not.toMatch(/not close/);
  });

  it('leaves a pool out of the rooms total, but not a room named beside one', () => {
    const pool = space('Swimming Pool', 18, 22.5);
    expect(roomsTotalSqft({ dimensions: { rooms: [...rooms, pool] } })).toBe(4533.4);
    expect(
      roomsTotalSqft({
        dimensions: { rooms: [space('Pool Table Room', 10, 10)] },
      }),
    ).toBe(100);
  });
});

/** Kimana's four RERA carpet areas (square metres), as the adapter reduces them. */
const KIMANA: RegulatorCarpetGroup[] = [
  {
    block: 'A',
    carpetAreaSqm: 369.54,
    flatCount: 36,
    firstFlat: 'A-301',
    lastFlat: 'A-2002',
  },
  {
    block: 'A',
    carpetAreaSqm: 572.59,
    flatCount: 2,
    firstFlat: 'A-2101',
    lastFlat: 'A-2102',
  },
  {
    block: 'B',
    carpetAreaSqm: 277.26,
    flatCount: 36,
    firstFlat: 'B-301',
    lastFlat: 'B-2002',
  },
  {
    block: 'B',
    carpetAreaSqm: 463.24,
    flatCount: 2,
    firstFlat: 'B-2101',
    lastFlat: 'B-2102',
  },
];

/** A unit type with one room whose area is `roomsSqft` (the real ones have many). */
const variant = (variantName: string, roomsSqft: number | null, carpetSqft?: number) => ({
  variantName,
  ...(roomsSqft === null
    ? {}
    : { dimensions: { rooms: [{ name: 'All rooms', areaSqft: roomsSqft }] } }),
  areas: carpetSqft === undefined ? [] : [{ basis: 'carpet', areaSqft: carpetSqft }],
});

/** Kimana's six unit types with the room totals stored in the local database. */
const KIMANA_TYPES = [
  variant('Block A - 3rd Floor Unit (301 & 302)', 3980.44),
  variant('Block A - Typical Floor Unit (401 to 2001 & 402 to 2002)', 3715.93),
  variant(
    'Block A Penthouse - Unit 2101 / 2102 (21st Floor Lower Level + 22nd Floor Upper Level)',
    5268.05,
  ),
  variant('Block B - 3rd Floor Unit (301 & 302)', 3515.72),
  variant('Block B - Typical Floor Unit (401 to 2001 & 402 to 2002)', 2894.53),
  variant(
    'Block B Penthouse - Unit 2101 / 2102 (21st Floor Lower Level + 22nd Floor Upper Level)',
    4217.14,
  ),
];

describe('reading a flat number', () => {
  it.each([
    ['A-301', 'A'],
    ['b-2102', 'B'],
    ['B1/204', 'B1'],
    ['C 12', 'C'],
    ['301', null],
    ['12-301', null],
    ['', null],
  ])('%s is in block %s', (flat, block) => {
    expect(blockOfFlat(flat)).toBe(block);
  });
});

describe('the block a unit type names', () => {
  it.each([
    ['Block A - 3rd Floor Unit', 'A'],
    ['Block B Penthouse - Unit 2101', 'B'],
    ['Tower C 3BHK', 'C'],
    ['wing-d typical', 'D'],
    ['Type A', null],
    ['3 BHK Premium', null],
    ['Block A and Block B duplex', null],
  ])('%s -> %s', (name, block) => {
    expect(blockNamedIn(name)).toBe(block);
  });
});

describe('grouping flats', () => {
  it('makes one group per block and carpet area, with the first and last flat in natural order', () => {
    const groups = groupCarpetAreas([
      { flatNumber: 'A-1001', carpetAreaSqm: 10 },
      { flatNumber: 'A-301', carpetAreaSqm: 10 },
      { flatNumber: 'A-302', carpetAreaSqm: 10 },
      { flatNumber: 'A-2101', carpetAreaSqm: 20 },
      { flatNumber: 'B-301', carpetAreaSqm: 10 },
      { flatNumber: '401', carpetAreaSqm: 5 },
    ]);
    expect(groups).toMatchObject([
      {
        block: 'A',
        carpetAreaSqm: 10,
        flatCount: 3,
        firstFlat: 'A-301',
        lastFlat: 'A-1001',
      },
      {
        block: 'A',
        carpetAreaSqm: 20,
        flatCount: 1,
        firstFlat: 'A-2101',
        lastFlat: 'A-2101',
      },
      {
        block: 'B',
        carpetAreaSqm: 10,
        flatCount: 1,
        firstFlat: 'B-301',
        lastFlat: 'B-301',
      },
      {
        block: null,
        carpetAreaSqm: 5,
        flatCount: 1,
        firstFlat: '401',
        lastFlat: '401',
      },
    ]);
  });
});

describe('converting once from square metres', () => {
  it('369.54 sq m is 3,977.70 sq ft, from the exact definition of the foot', () => {
    expect(groupSqft(KIMANA[0])).toBe(3977.7);
    expect(groupSqft(KIMANA[1])).toBe(6163.31);
  });
});

describe("a unit type's room total", () => {
  it('adds the rooms, never a balcony, and a foyer only when known to be inside the home', () => {
    expect(
      roomsTotalSqft({
        dimensions: {
          rooms: [
            { name: 'Hall', lengthFt: 10, widthFt: 20 },
            { name: 'Bedroom', areaSqft: 150 },
            { name: 'Unmeasured' },
          ],
          balconies: [{ name: 'Balcony', areaSqft: 999 }],
          foyer: { name: 'Foyer', lengthFt: 16.5, widthFt: 21 + 8 / 12 },
        },
      }),
    ).toBe(350);
    expect(roomsTotalSqft({ dimensions: { rooms: [] } })).toBeNull();
    expect(roomsTotalSqft({ variantName: 'x' })).toBeNull();
  });
});

describe("matching RERA carpet areas to Kimana's six unit types", () => {
  const { rows, proposedVariants } = compareCarpetAreas(KIMANA, KIMANA_TYPES);

  it('offers each type the RERA figure of its own block and kind of flat', () => {
    expect(rows.map((row) => row.reraSqft)).toEqual([
      3977.7, // A 3rd floor
      3977.7, // A typical: the same RERA area as the 3rd floor
      6163.31, // A penthouse
      2984.4, // B 3rd floor
      2984.4, // B typical
      4986.27, // B penthouse
    ]);
  });

  it("matches by the flat numbers each type's name prints", () => {
    expect(rows.every((row) => row.how === 'flat_number')).toBe(true);
    expect(rows[0].note).toMatch(/matched by the flat numbers/i);
    expect(rows[0].note).toMatch(/36 flats, A-301 to A-2002/);
  });

  it('proposes every type, none held yet, as new carpet-area values', () => {
    expect(rows.every((row) => row.status === 'not_held')).toBe(true);
    expect(proposedVariants).toHaveLength(6);
    expect(proposedVariants?.[2]).toMatchObject({
      areas: [{ basis: 'carpet', areaSqft: 6163.31 }],
    });
    // Rooms are carried through untouched.
    expect(proposedVariants?.[2].dimensions).toEqual(KIMANA_TYPES[2].dimensions);
  });

  it('shows the rooms-against-RERA gap without flagging ordinary reading noise', () => {
    expect(rows.map((row) => Math.round((row.roomsGap ?? 0) * 100))).toEqual([
      0, -7, -15, 18, -3, -15,
    ]);
    expect(rows.some((row) => row.roomsGapFlagged)).toBe(false);
  });
});

describe('the rooms cross-check', () => {
  it('flags room sizes saved in metres as feet, and offers no figure it cannot trust', () => {
    // Metres read as feet: about a tenth of the real area.
    const wrongUnit = [variant('Block A - Typical', 3716 / 10.7639)];
    const [row] = compareCarpetAreas(KIMANA, wrongUnit).rows;
    expect(row.reraSqft).toBeNull();
    expect(row.status).toBe('unmatched');
    expect(row.note).toMatch(/room sizes add up to 345 sq ft/i);
    expect(row.note).toMatch(/not close to any RERA carpet area/i);
    expect(row.note).toMatch(/unit/i);
  });

  it("flags a matched type whose rooms are far from RERA's figure", () => {
    // 5,400 sq ft of rooms against RERA's 3,978: 36% over, and still near enough
    // to be the same type (an undersized total is far more likely a wrong unit,
    // which the case above catches).
    const [row] = compareCarpetAreas([KIMANA[0]], [variant('Block A - Odd', 5400)]).rows;
    expect(row.reraSqft).toBe(3977.7);
    expect(row.roomsGap).toBeCloseTo(0.3575, 3);
    expect(row.roomsGapFlagged).toBe(true);
  });
});

describe('using the rooms total as the carpet area', () => {
  const rooms = (...areas: number[]) =>
    areas.map((areaSqft, i) => ({ name: `Room ${i}`, areaSqft }));
  const typed = (name: string, areaSqft: number[], carpet?: number) => ({
    variantName: name,
    dimensions: { rooms: rooms(...areaSqft) },
    areas: carpet === undefined ? [] : [{ basis: 'carpet', areaSqft: carpet }],
  });

  it("sets each type's carpet area to its rooms total, marked as an estimate, replacing what it held", () => {
    const { variants, changed, skipped } = roomsTotalsAsCarpet([
      typed('4 BHK Typical', [1000, 2060.4], 2835),
      { variantName: 'No rooms', areas: [{ basis: 'carpet', areaSqft: 900 }] },
      typed('5 BHK', [3000, 234.6]),
    ]);
    expect(changed).toEqual(['4 BHK Typical', '5 BHK']);
    expect(skipped).toEqual(['No rooms']);
    expect(variants[0].areas).toEqual([{ basis: 'carpet', areaSqft: 3060, estimated: true }]);
    // A type with nothing to add up keeps what it had, unmarked.
    expect(variants[1].areas).toEqual([{ basis: 'carpet', areaSqft: 900 }]);
    expect(variants[2].areas).toEqual([{ basis: 'carpet', areaSqft: 3235, estimated: true }]);
  });

  it('keeps the other areas and the rooms untouched', () => {
    const [{ areas, dimensions }] = roomsTotalsAsCarpet([
      {
        ...typed('X', [500]),
        areas: [
          { basis: 'super_built_up', areaSqft: 700 },
          { basis: 'carpet', areaSqft: 400 },
        ],
      },
    ]).variants;
    expect(areas).toEqual([
      { basis: 'super_built_up', areaSqft: 700 },
      { basis: 'carpet', areaSqft: 500, estimated: true },
    ]);
    expect(dimensions).toEqual({ rooms: rooms(500) });
  });

  it('offers the stated RERA figure to an estimate even when the two agree, so taking it clears the mark', () => {
    const [row] = compareCarpetAreas(KIMANA, [
      {
        ...variant('Block A - 3rd Floor', null),
        areas: [{ basis: 'carpet', areaSqft: 3978, estimated: true }],
      },
    ]).rows;
    expect(row.currentEstimated).toBe(true);
    expect(row.status).toBe('differs');
    const { proposedVariants } = compareCarpetAreas(KIMANA, [
      {
        ...variant('Block A - 3rd Floor', null),
        areas: [{ basis: 'carpet', areaSqft: 3978, estimated: true }],
      },
    ]);
    expect(proposedVariants?.[0].areas).toEqual([{ basis: 'carpet', areaSqft: 3977.7 }]);
  });
});

describe('matching rules', () => {
  it('takes the only area in a block without needing a reference', () => {
    const [row] = compareCarpetAreas([KIMANA[0]], [variant('Block A - Any', null)]).rows;
    expect(row).toMatchObject({
      reraSqft: 3977.7,
      how: 'only_area',
      status: 'not_held',
    });
  });

  it('offers nothing when a block has several areas and there is nothing to choose by', () => {
    const [row] = compareCarpetAreas(KIMANA, [variant('Block A - Any', null)]).rows;
    expect(row.reraSqft).toBeNull();
    expect(row.note).toMatch(/several carpet areas/i);
  });

  it("uses the type's own carpet area, over its rooms, to choose", () => {
    // Rooms say 5,268 (nearer the penthouse) but the held carpet area says 3,978.
    const [row] = compareCarpetAreas(KIMANA, [variant('Block A - X', 5268, 3977.7)]).rows;
    expect(row.reraSqft).toBe(3977.7);
    expect(row.status).toBe('same');
  });

  it('reads a flat RERA lists with a label after it, "1301 (PENTHOUSE)" (Green View, 2026-11-01)', () => {
    const sqm = (sqft: number) => sqft / 10.7639;
    const greenView: RegulatorCarpetGroup[] = [
      {
        block: null,
        carpetAreaSqm: sqm(1190.17),
        flatCount: 4,
        firstFlat: '201',
        lastFlat: '204',
        flats: ['201', '202', '203', '204'],
      },
      {
        block: null,
        carpetAreaSqm: sqm(1955.8),
        flatCount: 2,
        firstFlat: '1301 (PENTHOUSE)',
        lastFlat: '1304 (PENTHOUSE)',
        flats: ['1301 (PENTHOUSE)', '1304 (PENTHOUSE)'],
      },
    ];
    const [penthouse] = compareCarpetAreas(greenView, [
      { ...variant('Penthouse Unit Plan', 1688), unitNumbers: '1301, 1304' },
    ]).rows;
    expect(penthouse).toMatchObject({
      how: 'unit_numbers',
      registeredHomes: 2,
    });
    expect(penthouse.reraSqft).toBeCloseTo(1955.8, 1);
  });

  it("tries the other evidence when RERA lists none of a type's printed homes", () => {
    const [row] = compareCarpetAreas(
      [KIMANA[0]],
      [{ ...variant('Block A - Typical', 3700), unitNumbers: 'A-9901' }],
    ).rows;
    // The only area in its block, though the printed home is not listed.
    expect(row.reraSqft).toBe(3977.7);
    expect(row.how).toBe('only_area');
    expect(row.note).toMatch(/RERA lists none of the homes this unit type covers \(A-9901\)/);
  });

  it("never offers a typical floor's type the figure only the top floor has (Treetop, 2026-11-01)", () => {
    // RERA's four Treetop figures; the brochure's printed rooms come to 25% over
    // the typical floors' carpet, which put both types nearest B-1201's penthouse.
    const sqm = (sqft: number) => sqft / 10.7639;
    const treetop: RegulatorCarpetGroup[] = [
      {
        block: 'A',
        carpetAreaSqm: sqm(2114.14),
        flatCount: 18,
        firstFlat: 'A-301',
        lastFlat: 'A-1102',
      },
      {
        block: 'A',
        carpetAreaSqm: sqm(2871.7),
        flatCount: 2,
        firstFlat: 'A-1201',
        lastFlat: 'A-1202',
      },
      {
        block: 'B',
        carpetAreaSqm: sqm(2098.85),
        flatCount: 9,
        firstFlat: 'B-301',
        lastFlat: 'B-1101',
      },
      {
        block: 'B',
        carpetAreaSqm: sqm(2681.18),
        flatCount: 1,
        firstFlat: 'B-1201',
        lastFlat: 'B-1201',
      },
    ];
    const rows = compareCarpetAreas(treetop, [
      variant('Type 1 - 4 BHK', 2645),
      variant('Type 2 - 4 BHK', 2482),
    ]).rows;
    expect(rows[0].reraSqft).not.toBeCloseTo(2681.18, 0);
    expect(rows[1].reraSqft).not.toBeCloseTo(2681.18, 0);
  });

  it('does not offer a figure more than 40% from what the type shows', () => {
    const [row] = compareCarpetAreas(KIMANA, [variant('Block A - Small', 1500)]).rows;
    expect(row.reraSqft).toBeNull();
  });

  it('does not choose between two equally close areas', () => {
    const twins: RegulatorCarpetGroup[] = [
      {
        block: 'A',
        carpetAreaSqm: 100,
        flatCount: 1,
        firstFlat: 'A-1',
        lastFlat: 'A-1',
      },
      {
        block: 'A',
        carpetAreaSqm: 120,
        flatCount: 1,
        firstFlat: 'A-2',
        lastFlat: 'A-2',
      },
    ];
    const middle = (groupSqft(twins[0]) + groupSqft(twins[1])) / 2;
    const [row] = compareCarpetAreas(twins, [variant('Block A - Mid', middle)]).rows;
    expect(row.reraSqft).toBeNull();
    expect(row.note).toMatch(/equally close/i);
  });

  it("does not take 'Type A' for block A, and does not choose among every block by a rooms total", () => {
    // No block is named, so every area in the project is a candidate; a room total
    // is not evidence enough to pick one of them (Maruti 360, 2026-10-08).
    const [byRooms] = compareCarpetAreas(KIMANA, [variant('Type A', 4200)]).rows;
    expect(byRooms.reraSqft).toBeNull();
    expect(byRooms.note).toMatch(/does not say which block|nothing in this/i);
    // A held carpet area 5.6% from the nearest RERA figure does not agree with
    // any: nothing is offered across blocks on closeness (Avant, 2026-10-13).
    const [held] = compareCarpetAreas(KIMANA, [variant('Type A', null, 4200)]).rows;
    expect(held.reraSqft).toBeNull();
    expect(held.note).toMatch(/no RERA carpet area in this project agrees/i);
    const [none] = compareCarpetAreas(KIMANA, [variant('Type A', null)]).rows;
    expect(none.reraSqft).toBeNull();
  });

  it('offers nothing to types named for a configuration, not a block, in a project with several blocks', () => {
    // Maruti 360: unit types named for a configuration, not a block.
    const maruti = [
      variant('4 BHK Typical Floor Plan', 3060),
      variant('5 BHK Typical Floor Plan', 3234),
      variant('5 BHK Penthouse - Lower & Upper Floor Plan', 3046),
    ];
    const { rows, proposedVariants } = compareCarpetAreas(KIMANA, maruti);
    expect(rows.map((row) => row.reraSqft)).toEqual([null, null, null]);
    // No RERA figure is guessed; their rooms totals stand in, marked ~ (owner,
    // 2026-11-02), rather than leaving the types blank.
    expect(proposedVariants?.map((type) => type.areas)).toEqual([
      [{ basis: 'carpet', areaSqft: 3060, estimated: true }],
      [{ basis: 'carpet', areaSqft: 3234, estimated: true }],
      [{ basis: 'carpet', areaSqft: 3046, estimated: true }],
    ]);
  });

  it('says so when RERA lists no flats in the block a type names', () => {
    const [row] = compareCarpetAreas([KIMANA[0]], [variant('Block Z - X', 3900)]).rows;
    expect(row.reraSqft).toBeNull();
    expect(row.note).toMatch(/no flats in block Z/i);
  });

  it('proposes nothing when RERA lists no areas, and when everything already matches', () => {
    expect(compareCarpetAreas([], KIMANA_TYPES).proposedVariants).toBeNull();
    // With nothing listed, the one note lives above the table, not on each row.
    expect(compareCarpetAreas([], KIMANA_TYPES).rows[0].note).toBeNull();
    const held = compareCarpetAreas(KIMANA, [
      variant('Block A - 3rd', 3980, 3977.7),
      variant('Block B - 3rd', 3500, 2984.4),
    ]);
    expect(held.rows.map((row) => row.status)).toEqual(['same', 'same']);
    expect(held.proposedVariants).toBeNull();
  });

  it('replaces a different held carpet area and keeps every other area', () => {
    const { rows, proposedVariants } = compareCarpetAreas(KIMANA, [
      {
        variantName: 'Block A - 3rd',
        areas: [
          { basis: 'super_built_up', areaSqft: 5000 },
          // RERA's 369.54 sq m as a brochure printing x 10.76 rounds it.
          { basis: 'carpet', areaSqft: 3976 },
        ],
      },
    ]);
    expect(rows[0].status).toBe('differs');
    expect(proposedVariants?.[0].areas).toEqual([
      { basis: 'super_built_up', areaSqft: 5000 },
      { basis: 'carpet', areaSqft: 3977.7 },
    ]);
  });

  it('copes with no unit types and with malformed ones', () => {
    expect(compareCarpetAreas(KIMANA, undefined).rows).toEqual([]);
    expect(compareCarpetAreas(KIMANA, [null, 3, { nope: true }]).rows).toEqual([]);
  });
});

describe('sizes that run against bedroom counts', () => {
  const row = (variantName: string, roomsTotalSqft: number | null, reraSqft: number | null) =>
    ({
      variantName,
      currentSqft: null,
      currentEstimated: false,
      reraSqft,
      groupLabel: null,
      how: null,
      roomsTotalSqft,
      roomsGap: null,
      status: 'not_held',
    }) as unknown as Parameters<typeof sizeOrderProblems>[0][number];

  it('flags a 6 BHK that reads smaller than a 5 BHK (Adani Belrosa)', () => {
    const problems = sizeOrderProblems([
      row('Block D - Typical 5 BHK', 3434, 3315),
      row('Block D - Duplex 6 BHK (Lower & Upper Level)', 3541, 3315),
      row('Block A & B - Duplex 5 BHK (Lower & Upper Level)', 3930, 4677),
    ]);
    expect(problems).toEqual([
      expect.stringContaining(
        'The rooms total for Block D - Duplex 6 BHK (Lower & Upper Level) (3,541 sq ft) is smaller than for Block A & B - Duplex 5 BHK',
      ),
      expect.stringContaining(
        'The RERA carpet area offered for Block D - Duplex 6 BHK (Lower & Upper Level) (3,315 sq ft) is smaller than for Block A & B - Duplex 5 BHK',
      ),
    ]);
  });

  it('says nothing when sizes follow the bedrooms, or differ only by reading noise', () => {
    expect(
      sizeOrderProblems([
        row('4 BHK', 2727, 2708),
        row('5 BHK', 2700, 3315),
        row('6 BHK Duplex', 6150, 6023),
        row('Clubhouse', 9000, null),
      ]),
    ).toEqual([]);
  });
});

describe("a foyer counts towards carpet area only inside the home's door", () => {
  const variant = (insideHome?: boolean) => ({
    dimensions: {
      rooms: [{ name: 'Living', areaSqft: 3100 }],
      foyer: {
        name: 'Foyer',
        lengthFt: 16.5,
        widthFt: 21 + 8 / 12,
        ...(insideHome === undefined ? {} : { insideHome }),
      },
      balconies: [{ name: 'Balcony', areaSqft: 200 }],
    },
  });

  it('counts a foyer inside the door, never a lift lobby outside it, and leaves out one not known', async () => {
    const { foyerOf } = await import('./carpet-area');
    expect(roomsTotalSqft(variant(true))).toBe(3457.5);
    // Adani Belrosa: the "foyer" is the private lift lobby, outside the door.
    expect(roomsTotalSqft(variant(false))).toBe(3100);
    expect(roomsTotalSqft(variant())).toBe(3100);
    expect(foyerOf(variant(false))).toEqual({
      sqft: 357.5,
      insideHome: false,
      names: ['Foyer'],
    });
    expect(foyerOf(variant())).toEqual({
      sqft: 357.5,
      insideHome: null,
      names: ['Foyer'],
    });
    expect(foyerOf({ dimensions: { rooms: [] } })).toBeNull();
  });

  it("reports the lift lobby outside the door, not 'unknown', when a small foyer inside is listed too", async () => {
    const { foyerOf } = await import('./carpet-area');
    const both = {
      dimensions: {
        foyer: {
          name: 'PERSONAL FOYER',
          lengthFt: 22.67,
          widthFt: 14.5,
          insideHome: false,
        },
        rooms: [
          {
            name: 'Lower: FOYER',
            lengthFt: 6.5,
            widthFt: 8.67,
            insideHome: true,
          },
          { name: 'Living', lengthFt: 20, widthFt: 20 },
        ],
      },
    };
    expect(foyerOf(both)).toEqual({
      sqft: 328.72,
      insideHome: false,
      names: ['PERSONAL FOYER'],
    });
    // The inside foyer is in the rooms total; the lobby outside is not.
    expect(roomsTotalSqft(both)).toBe(456.36);
  });

  it('leaves out any space the plan puts outside the door, whatever its name', async () => {
    const { foyerOf } = await import('./carpet-area');
    // Shilp Residency's penthouse: the arrival by the stairs and the foyer by
    // the lifts are both outside the entrance (2026-10-30).
    const penthouse = {
      dimensions: {
        rooms: [
          {
            name: 'Lower: Arrival',
            lengthFt: 6.5,
            widthFt: 14,
            insideHome: false,
          },
          {
            name: 'Lower: Foyer',
            lengthFt: 10,
            widthFt: 13,
            insideHome: false,
          },
          { name: 'Lower: Vestibule', lengthFt: 7, widthFt: 8 },
          { name: 'Lower: Drawing room', lengthFt: 15, widthFt: 20 },
        ],
      },
    };
    expect(roomsTotalSqft(penthouse)).toBe(356);
    expect(foyerOf(penthouse)).toEqual({
      sqft: 221,
      insideHome: false,
      names: ['Lower: Arrival', 'Lower: Foyer'],
    });
  });

  it('treats a room named as a lobby like the foyer', () => {
    expect(
      roomsTotalSqft({
        dimensions: {
          rooms: [
            { name: 'Living', areaSqft: 1000 },
            { name: 'Private Lift Lobby', areaSqft: 120, insideHome: false },
            { name: 'Entrance Foyer', areaSqft: 80, insideHome: true },
          ],
        },
      }),
    ).toBe(1080);
  });
});

describe("matching a unit type to RERA's flats (2026-10-09)", () => {
  // Maruti 360's block A: the same carpet area on every floor, but the first floor
  // has a private terrace (237.34 sq m against 21.78).
  const maruti = groupCarpetAreas([
    { flatNumber: 'A-101', carpetAreaSqm: 251.56, exclusiveAreaSqm: 237.34 },
    ...[2, 3, 4, 5, 6, 7, 8].map((floor) => ({
      flatNumber: `A-${floor}01`,
      carpetAreaSqm: 251.56,
      exclusiveAreaSqm: 21.78,
    })),
  ]);
  const record = maruti;
  const typical = {
    variantName: 'Typical 4 BHK - Block A',
    dimensions: {
      rooms: [{ name: 'Living', areaSqft: 2600 }],
      balconies: [{ name: 'Balcony', areaSqft: 230 }],
    },
  };
  const terraceFlat = {
    variantName: 'Typical 4 BHK with Terrace - Block A',
    dimensions: {
      rooms: [{ name: 'Living', areaSqft: 2600 }],
      balconies: [{ name: 'Terrace', areaSqft: 2500 }],
    },
  };

  it('keeps a first-floor terrace flat apart from the typical floors', () => {
    expect(maruti).toHaveLength(2);
    expect(maruti.map((group) => group.flatCount).sort()).toEqual([1, 7]);
  });

  it('tells the two apart by their balconies and terraces', () => {
    const { rows } = compareCarpetAreas(record, [typical, terraceFlat]);
    expect(rows[0].groupLabel).toContain('7 flats');
    expect(rows[1].groupLabel).toContain('A-101');
  });

  it("takes the group of a flat number the unit type's name prints, exactly", () => {
    const { rows } = compareCarpetAreas(record, [
      { variantName: 'Block A - Unit 101', dimensions: { rooms: [] } },
    ]);
    expect(rows[0]).toMatchObject({ how: 'flat_number' });
    expect(rows[0].groupLabel).toContain('A-101');
  });

  it('chooses the typical floors when nothing else tells two same-carpet groups apart', () => {
    const { rows } = compareCarpetAreas(record, [
      {
        variantName: 'Typical 4 BHK - Block A',
        dimensions: { rooms: [{ name: 'Living', areaSqft: 2600 }] },
      },
    ]);
    expect(rows[0].groupLabel).toContain('7 flats');
  });
});

describe('a vestibule is a room inside the home', () => {
  it('counts a vestibule even in the foyer slot, and leaves out a personal foyer outside', () => {
    expect(
      roomsTotalSqft({
        dimensions: {
          rooms: [
            { name: 'Living', areaSqft: 1000 },
            { name: 'Personal Foyer', areaSqft: 200, insideHome: false },
          ],
          foyer: { name: 'Vestibule', areaSqft: 90 },
        },
      }),
    ).toBe(1090);
  });
});

describe("matching Maruti 360's duplexes and penthouses (2026-10-09)", () => {
  const group = (block: string, carpetSqm: number, exclusiveSqm: number, flats: string[]) => ({
    block,
    carpetAreaSqm: carpetSqm,
    flatCount: flats.length,
    firstFlat: flats[0],
    lastFlat: flats[flats.length - 1],
    exclusiveAreaMinSqm: exclusiveSqm,
    exclusiveAreaMaxSqm: exclusiveSqm,
    flats,
  });
  // sq ft = sq m x 10.7639
  const groups = [
    group('A', 263.38, 27.87, ['A-301', 'A-3302']), // 2,835 typical 4 BHK
    group('A', 504.0, 54.53, ['A-3401']), // 5,425 4 BHK duplex
    group('A', 492.0, 92.9, ['A-3601', 'A-3602']), // 5,296 4 BHK penthouse
    group('B', 349.87, 42.74, ['B-401', 'B-3302']), // 3,766 typical 5 BHK
    group('B', 562.0, 60.0, ['B-3401']), // 6,049 5 BHK duplex
    group('B', 590.0, 176.98, ['B-3601', 'B-3602']), // 6,351 5 BHK penthouse
  ];
  const unit = (variantName: string, rooms: number, balconies: number) => ({
    variantName,
    dimensions: {
      rooms: [{ name: 'Rooms', areaSqft: rooms }],
      balconies: [{ name: 'Terrace', areaSqft: balconies }],
    },
    // The held ~ estimate is an older, inflated rooms total.
    areas: [{ basis: 'carpet', areaSqft: rooms * 1.1, estimated: true }],
  });

  it('with no block named, offers a figure only where rooms and balconies together point clearly at one (2026-10-15)', () => {
    const { rows } = compareCarpetAreas(groups, [
      // Inflated rooms that fit A's duplex and B's about equally: nothing.
      unit('4 BHK Duplex - Lower & Upper Floor Plan', 5563, 600),
      // 1,900 sq ft of terraces: only B's penthouse has that.
      unit('5 BHK Penthouse - Lower & Upper Floor Plan', 5863, 1900),
    ]);
    expect(rows[0].reraSqft).toBeNull();
    expect(rows[0].note).toMatch(/says which block/i);
    expect(rows[1].groupLabel).toContain('B-3601');
    expect(rows[1].how).toBe('rooms_and_balconies');
  });

  it('matches each to its own group within its block, never one group to two unit types', () => {
    const { rows } = compareCarpetAreas(groups, [
      unit('Block A - 4 BHK Duplex - Lower & Upper Floor Plan', 5563, 600),
      unit('Block A - 4 BHK Penthouse - Lower & Upper Floor Plan', 5167, 1000),
      unit('Block B - 5 BHK Duplex - Lower & Upper Floor Plan', 6079, 640),
      // Its rooms are nearer the duplex's 6,049; its 1,900 sq ft of terraces
      // rule that out (the duplex's balconies are 646).
      unit('Block B - 5 BHK Penthouse - Lower & Upper Floor Plan', 5863, 1900),
    ]);
    expect(rows.map((row) => row.groupLabel?.match(/\(([^)]*)\)/)?.[1])).toEqual([
      'A-3401',
      '2 flats, A-3601 to A-3602',
      'B-3401',
      '2 flats, B-3601 to B-3602',
    ]);
    expect(rows.every((row) => !row.note?.includes('shares this RERA group'))).toBe(true);
  });

  it('lets a terrace choose only between carpet areas that are about equally close', () => {
    // 5,167 sq ft of rooms: A's penthouse (5,296) is 2.5% away, B's (6,351) 23%:
    // B's 1,905 sq ft terrace being nearer to 1,000 does not outweigh that.
    const { rows } = compareCarpetAreas(groups, [
      unit('Block A - 4 BHK Penthouse - Lower & Upper Floor Plan', 5167, 1000),
    ]);
    expect(rows[0].groupLabel).toContain('A-3601');
  });

  it('does not warn that a 5 BHK typical flat is smaller than a 4 BHK penthouse', () => {
    const { rows } = compareCarpetAreas(groups, [
      unit('4 BHK Penthouse - Lower & Upper Floor Plan', 5167, 1000),
      unit('5 BHK Typical Floor Plan', 3584, 460),
    ]);
    expect(sizeOrderProblems(rows)).toEqual([]);
  });
});

describe("matching Avant's twelve unit types exactly (2026-10-13)", () => {
  // RERA's flat list for Avant, as square metres (the sq ft the panel showed,
  // divided back by 10.7639), and the brochure's printed area tables (pages
  // 14 to 25). Every brochure figure is RERA's square metres x 10.76.
  const sqm = (sqft: number) => Math.round((sqft / 10.7639) * 100) / 100;
  const g = (
    block: string,
    carpetSqft: number,
    balconySqft: number,
    flatCount: number,
    firstFlat: string,
    lastFlat: string,
  ): RegulatorCarpetGroup => ({
    block,
    carpetAreaSqm: sqm(carpetSqft),
    flatCount,
    firstFlat,
    lastFlat,
    exclusiveAreaMinSqm: sqm(balconySqft),
    exclusiveAreaMaxSqm: sqm(balconySqft),
  });
  const AVANT = [
    g('A', 2218.22, 332.82, 6, 'A-102', 'A-801'),
    g('A', 2223.18, 377.92, 4, 'A-302', 'A-1001'),
    g('A', 2286.68, 210.86, 7, 'A-202', 'A-1002'),
    g('A', 2291.53, 255.97, 3, 'A-101', 'A-701'),
    g('B', 2112.74, 92.89, 3, 'B-202', 'B-802'),
    g('B', 2113.92, 92.89, 2, 'B-302', 'B-902'),
    g('B', 2117.37, 92.89, 1, 'B-602', 'B-602'),
    g('B', 2120.27, 173.94, 4, 'B-102', 'B-1002'),
    g('B', 2152.35, 259.41, 1, 'B-603', 'B-603'),
    g('B', 2152.35, 259.73, 2, 'B-203', 'B-803'),
    g('B', 2156.98, 302.68, 2, 'B-403', 'B-1003'),
    g('B', 2232.76, 180.62, 3, 'B-303', 'B-903'),
    g('B', 2237.38, 223.57, 2, 'B-103', 'B-703'),
    g('B', 2359.77, 158.98, 3, 'B-201', 'B-801'),
    g('B', 2359.88, 160.38, 2, 'B-301', 'B-901'),
    g('B', 2361.17, 158.98, 1, 'B-601', 'B-601'),
    g('B', 2362.46, 210.86, 4, 'B-101', 'B-1001'),
  ];
  // [type, block on its key plan, carpet, balcony], as printed.
  const BROCHURE: [string, string, number, number][] = [
    ['1.1', 'A', 2290.7, 255.87],
    ['1.2', 'A', 2222.37, 377.78],
    ['1.3', 'A', 2217.42, 332.7],
    ['1.4', 'A', 2285.85, 210.79],
    ['2.1', 'B', 2361.6, 210.79],
    ['2.2', 'B', 2358.91, 158.93],
    ['3.1', 'B', 2119.5, 173.88],
    ['3.2', 'B', 2119.5, 92.86],
    ['4.1', 'B', 2236.57, 223.49],
    ['4.2', 'B', 2151.57, 259.64],
    ['4.3', 'B', 2231.95, 180.55],
    ['4.4', 'B', 2156.2, 302.57],
  ];
  const flatsOf = (label: string | null) => label?.match(/\(([^)]*)\)/)?.[1];

  it("never gives a type another block's figure, and leaves undecided what only a balcony area could decide", () => {
    // As extracted on 2026-10-13: the carpet area only, no block in the name.
    const { rows } = compareCarpetAreas(
      AVANT,
      BROCHURE.map(([type, , carpet]) => ({
        variantName: `Sub Unit Type ${type}`,
        areas: [{ basis: 'carpet', areaSqft: carpet }],
      })),
    );
    expect(rows.map((row) => flatsOf(row.groupLabel) ?? null)).toEqual([
      '3 flats, A-101 to A-701',
      '4 flats, A-302 to A-1001',
      '6 flats, A-102 to A-801',
      '7 flats, A-202 to A-1002',
      '4 flats, B-101 to B-1001',
      '3 flats, B-201 to B-801',
      // 3.1 and 3.2 print the same carpet area: only their balconies differ.
      null,
      null,
      '2 flats, B-103 to B-703',
      '2 flats, B-203 to B-803',
      '3 flats, B-303 to B-903',
      '2 flats, B-403 to B-1003',
    ]);
    expect(rows.every((row) => row.how === 'exact' || row.how === null)).toBe(true);
    expect(rows[6].note).toMatch(/fits .*3\.2 equally well/);
    // B-301/B-901 and B-601 belong to 2.2, but carpet alone cannot say so.
    expect(rows[5].note).toMatch(/B-601\) fits .*2\.1 equally well/);
    expect(rows[2].reraSqft).toBeCloseTo(2218.22, 1);
  });

  it('matches every type to its own flats once the block and balcony area are read', () => {
    const { rows, proposedVariants } = compareCarpetAreas(
      AVANT,
      BROCHURE.map(([type, block, carpet, balcony]) => ({
        variantName: `Block ${block} - Sub Unit Type ${type}`,
        areas: [
          { basis: 'carpet', areaSqft: carpet },
          { basis: 'balcony', areaSqft: balcony },
        ],
      })),
    );
    expect(rows.map((row) => flatsOf(row.groupLabel))).toEqual([
      '3 flats, A-101 to A-701',
      '4 flats, A-302 to A-1001',
      '6 flats, A-102 to A-801',
      '7 flats, A-202 to A-1002',
      '4 flats, B-101 to B-1001',
      '3 flats, B-201 to B-801',
      '4 flats, B-102 to B-1002',
      '3 flats, B-202 to B-802',
      '2 flats, B-103 to B-703',
      '2 flats, B-203 to B-803',
      '3 flats, B-303 to B-903',
      '2 flats, B-403 to B-1003',
    ]);
    // Type 2.2's six flats are three RERA groups; 3.2's too.
    expect(rows[5].note).toMatch(/6 flats in 3 RERA groups/);
    expect(rows[7].note).toMatch(/6 flats in 3 RERA groups/);
    expect(rows[8].note).toMatch(/4\.2|B-103/);
    expect(rows[9].note).toMatch(/3 flats in 2 RERA groups/);
    expect(rows.every((row) => !/equally well/.test(row.note ?? ''))).toBe(true);
    // RERA's exact conversion replaces the brochure's x 10.76 figure, for the
    // carpet area and the balcony and terrace area of the same flat alike.
    const areas = proposedVariants?.[0].areas as {
      basis: string;
      areaSqft: number;
    }[];
    expect(areas.map((area) => area.basis)).toEqual(['carpet', 'balcony']);
    expect(areas[0].areaSqft).toBe(rows[0].reraSqft);
    expect(areas[1].areaSqft).toBeCloseTo(255.87, 0);
    expect(rows[0].reraSqft).toBeCloseTo(2291.53, 1);
  });

  it("rules out a figure whose stated balcony area is more than RERA's whole exclusive area", () => {
    const [row] = compareCarpetAreas(AVANT, [
      {
        variantName: 'Block B - Sub Unit Type 2.1',
        areas: [
          { basis: 'carpet', areaSqft: 2361.6 },
          { basis: 'balcony', areaSqft: 5000 },
        ],
      },
    ]).rows;
    expect(row.reraSqft).toBeNull();
    expect(row.note).toMatch(/no RERA carpet area in block B agrees/i);
  });

  it("takes a smaller stated balcony as a part of RERA's exclusive area, not a disagreement (Amaris, 2026-10-15)", () => {
    const [row] = compareCarpetAreas(AVANT, [
      {
        variantName: 'Block B - Sub Unit Type 2.1',
        areas: [
          { basis: 'carpet', areaSqft: 2361.6 },
          { basis: 'balcony', areaSqft: 100 },
        ],
      },
    ]).rows;
    expect(row.reraSqft).toBeCloseTo(2362.46, 1);
    expect(row.how).toBe('exact');
  });
});

describe('a room count the configuration cannot hold (2026-10-13)', () => {
  const rooms = (...names: string[]) => ({
    dimensions: {
      rooms: names.map((name) => ({ name, lengthFt: 6, widthFt: 5 })),
    },
  });

  it('does not count toilets against the configuration (owner, 2026-10-15)', () => {
    // A duplex with a bath for most bedrooms holds more toilets than its name
    // has bedrooms; that is not a sign of a neighbouring home's rooms.
    expect(
      roomCountProblem(
        '4 BHK Duplex',
        rooms(
          'Toilet',
          'Toilet',
          'Dress & Toilet',
          'Toilet',
          'G.Toilet',
          'Toilet',
          'Toilet',
          'Toilet',
          'G.Toilet',
          'Dress & Toilet',
          'S.Room',
        ),
      ),
    ).toBeNull();
  });

  it("flags a second servant's room", () => {
    expect(roomCountProblem('3 BHK', rooms('S.Room', 'Servant Room'))).toMatch(/2 servant's rooms/);
  });
});

describe('a flat number and a stated carpet area that disagree (Anamika, 2026-10-13)', () => {
  const groups: RegulatorCarpetGroup[] = [
    {
      block: 'B',
      carpetAreaSqm: 153.13,
      flatCount: 84,
      firstFlat: 'B-201',
      lastFlat: 'B-3004',
    },
    {
      block: 'B',
      carpetAreaSqm: 156.34,
      flatCount: 28,
      firstFlat: 'B-202',
      lastFlat: 'B-3002',
    },
  ];

  it('offers neither, and says which way each points', () => {
    const stated = groupSqft(groups[1]);
    const [row] = compareCarpetAreas(groups, [
      {
        variantName: 'Block B - Type 1 (Unit 201)',
        areas: [{ basis: 'carpet', areaSqft: stated }],
      },
    ]).rows;
    expect(row.reraSqft).toBeNull();
    expect(row.note).toMatch(/points to Block B.*B-201.*exactly Block B.*B-202/);
  });

  it('takes the flat number when the stated area agrees with it', () => {
    const [row] = compareCarpetAreas(groups, [
      {
        variantName: 'Block B - Type 1 (Unit 202)',
        areas: [{ basis: 'carpet', areaSqft: groupSqft(groups[1]) }],
      },
    ]).rows;
    expect(row.how).toBe('flat_number');
    expect(row.reraSqft).toBe(groupSqft(groups[1]));
  });
});

describe("finding RERA's closest flat for each of Maruti 360's homes (2026-10-15)", () => {
  // RERA's list as the regulator gives it (sq ft and balcony and terrace sq ft).
  const SQM = 10.7639;
  const group = (
    block: string,
    sqft: number,
    balconySqft: number,
    flats: string[],
    flatCount = flats.length,
  ) => ({
    block,
    carpetAreaSqm: Math.round((sqft / SQM) * 100) / 100,
    flatCount,
    firstFlat: flats[0],
    lastFlat: flats[flats.length - 1],
    exclusiveAreaMinSqm: Math.round((balconySqft / SQM) * 100) / 100,
    exclusiveAreaMaxSqm: Math.round((balconySqft / SQM) * 100) / 100,
  });
  const groups = [
    group('A', 2800, 300, ['A-701', 'A-3201'], 7),
    group('A', 2832, 300, ['A-302', 'A-3202'], 28),
    group('A', 2832, 300, ['A-3301']),
    group('A', 2835, 300, ['A-301', 'A-3302'], 22),
    group('A', 5225, 945, ['A-3601']),
    group('A', 5255, 945, ['A-3602']),
    group('A', 5419, 587, ['A-3402']),
    group('A', 5425, 587, ['A-3401']),
    group('B', 3766, 460, ['B-401', 'B-3302'], 56),
    group('B', 3794, 860, ['B-301']),
    group('B', 3794, 930, ['B-302']),
    group('B', 6351, 1905, ['B-3601', 'B-3602']),
    group('B', 7025, 874, ['B-3401', 'B-3402']),
  ];
  // Rooms and balconies of one home each, as read off the plans by hand.
  const home = (variantName: string, rooms: number, balconies: number, held?: number) => ({
    variantName,
    dimensions: {
      rooms: [{ name: 'Rooms', areaSqft: rooms }],
      balconies: [{ name: 'Verandah and terrace', areaSqft: balconies }],
    },
    areas: held === undefined ? [] : [{ basis: 'carpet', areaSqft: held }],
  });
  const flatsOf = (label: string | null) => label?.match(/\(([^)]*)\)/)?.[1] ?? null;

  it("finds each home's flat from its rooms and balconies, with nothing held", () => {
    const { rows } = compareCarpetAreas(groups, [
      home('4 BHK Typical Floor Plan', 2708, 227),
      home('4 BHK Duplex - Lower & Upper Floor Plan', 4752, 464),
      home('4 BHK Penthouse - Lower & Upper Floor Plan', 4664, 1004),
      home('5 BHK Typical Floor Plan', 3648, 337),
      home('5 BHK Duplex - Lower & Upper Floor Plan', 6456, 750),
      home('5 BHK Penthouse - Lower & Upper Floor Plan', 5824, 1855),
    ]);
    expect(rows.map((row) => flatsOf(row.groupLabel))).toEqual([
      '28 flats, A-302 to A-3202',
      expect.stringMatching(/^A-340[12]$/),
      expect.stringMatching(/^A-360[12]$/),
      '56 flats, B-401 to B-3302',
      '2 flats, B-3401 to B-3402',
      '2 flats, B-3601 to B-3602',
    ]);
    expect(rows.every((row) => row.how === 'rooms_and_balconies')).toBe(true);
  });

  it('does not let a figure taken earlier from the wrong flat confirm itself', () => {
    const { rows } = compareCarpetAreas(groups, [
      // Held A-3602's 5,255 (chosen when its rooms were read twice).
      home('5 BHK Penthouse - Lower & Upper Floor Plan', 5824, 1855, 5255.07),
      // Held the penthouse's 6,351.
      home('5 BHK Duplex - Lower & Upper Floor Plan', 6456, 750, groupSqft(groups[11])),
      // Held its own flat's figure: kept, as an exact match.
      home('4 BHK Penthouse - Lower & Upper Floor Plan', 4664, 1004, 5225.03),
    ]);
    expect(flatsOf(rows[0].groupLabel)).toBe('2 flats, B-3601 to B-3602');
    expect(rows[0].how).toBe('rooms_and_balconies');
    expect(rows[0].note).toMatch(/do not fit that flat/);
    expect(flatsOf(rows[1].groupLabel)).toBe('2 flats, B-3401 to B-3402');
    expect(rows[1].status).toBe('differs');
    expect(flatsOf(rows[2].groupLabel)).toBe('A-3601');
    expect(rows[2].how).toBe('exact');
  });

  it('writes the balcony and terrace area of the same flat with its carpet area', () => {
    const { proposedVariants } = compareCarpetAreas(groups, [
      home('5 BHK Penthouse - Lower & Upper Floor Plan', 5824, 1855, 5255.07),
    ]);
    const areas = (proposedVariants?.[0].areas ?? []) as {
      basis: string;
      areaSqft: number;
    }[];
    expect(areas.find((a) => a.basis === 'carpet')?.areaSqft).toBeCloseTo(6351, 0);
    expect(areas.find((a) => a.basis === 'balcony')?.areaSqft).toBeCloseTo(1905, 0);
  });

  it('keeps a stated figure when its rooms or balconies are not clear evidence against it', () => {
    // Same carpet, rooms a little off, no balconies measured: the stated figure stands.
    const { rows } = compareCarpetAreas(groups, [
      {
        variantName: '4 BHK Duplex - Lower & Upper Floor Plan',
        dimensions: { rooms: [{ name: 'Rooms', areaSqft: 4500 }] },
        areas: [{ basis: 'carpet', areaSqft: 5425.0 }],
      },
    ]);
    expect(rows[0].how).toBe('exact');
  });
});

describe('a figure another unit type took (Amaris, 2026-10-15)', () => {
  const SQM = 10.7639;
  const group = (block: string, sqft: number, balcony: number, flat: string) => ({
    block,
    carpetAreaSqm: Math.round((sqft / SQM) * 100) / 100,
    flatCount: 4,
    firstFlat: `${flat}01`,
    lastFlat: `${flat}04`,
    exclusiveAreaMinSqm: Math.round((balcony / SQM) * 100) / 100,
    exclusiveAreaMaxSqm: Math.round((balcony / SQM) * 100) / 100,
  });
  const groups = [group('A', 3926.46, 940, 'A-12'), group('B', 3926.46, 940, 'B-12')];

  it('says which unit type has it, and what to do when that type is not in the brochure', () => {
    const { rows } = compareCarpetAreas(groups, [
      {
        variantName: 'Duplex Penthouse Type A',
        areas: [
          { basis: 'carpet', areaSqft: 3926.46 },
          { basis: 'balcony', areaSqft: 303.97 },
        ],
      },
      {
        variantName: 'Duplex Penthouse Type D',
        areas: [
          { basis: 'carpet', areaSqft: 3926.46 },
          { basis: 'balcony', areaSqft: groupExclusiveSqft(groups[0])! },
        ],
      },
    ]);
    expect(rows[0].reraSqft).toBeNull();
    expect(rows[0].note).toMatch(/Duplex Penthouse Type D states it too/);
    expect(rows[1].reraSqft).not.toBeNull();
  });

  it("matches the brochure's type once the extra one is removed", () => {
    const { rows } = compareCarpetAreas(groups, [
      {
        variantName: 'Duplex Penthouse Type A',
        areas: [
          { basis: 'carpet', areaSqft: 3926.46 },
          { basis: 'balcony', areaSqft: 303.97 },
        ],
      },
    ]);
    expect(rows[0].how).toBe('exact');
  });
});

describe('flatsInRanges', () => {
  it("reads a run printed with bare hyphens as one flat on each floor (Blue Bell's C-104-1404)", () => {
    const listed = ['C-104', 'C-204', 'C-304', 'C-203', 'C-1404', 'D-204'];
    expect(flatsInRanges('C-104-1404', listed)).toEqual({
      selected: ['C-104', 'C-204', 'C-304', 'C-1404'],
      unread: [],
    });
    expect(
      flatsInRanges('B-101-1401, B-104-1404', [
        'B-101',
        'B-104',
        'B-201',
        'B-1404',
      ]).selected.sort(),
    ).toEqual(['B-101', 'B-104', 'B-1404', 'B-201']);
  });

  it("reads a tower named with a digit (Godrej Altus's T1-103)", () => {
    const listed = ['T1-103', 'T1-203', 'T2-103', 'T1-1103'];
    expect(flatsInRanges('T1-103 to T1-1103', listed).selected).toEqual([
      'T1-103',
      'T1-203',
      'T1-1103',
    ]);
    expect(flatsInRanges('T2-103', listed).selected).toEqual(['T2-103']);
  });

  it('splits a printed list on the word and', () => {
    expect(flatsInRanges('301 and 302', ['301', '302', '303'])).toEqual({
      selected: ['301', '302'],
      unread: [],
    });
  });

  it('reads a flat RERA lists by its levels as that flat (Triveni 84)', () => {
    const listed = ['B-2101', 'B-2201/L+2201/U', 'B-2202/L+2202/U'];
    expect(flatsInRanges('2201', listed)).toEqual({
      selected: ['B-2201/L+2201/U'],
      unread: [],
    });
    expect(flatsInRanges('2202', listed).selected).toEqual(['B-2202/L+2202/U']);
    // A typical floors' run stops short of the penthouses.
    expect(flatsInRanges('201 TO 2101', listed).selected).toEqual(['B-2101']);
  });

  // The North Park's brochure against GujRERA's own list (2026-10-18).
  const listed = [
    'B-09',
    'B-10',
    'B-11',
    'B-12',
    'B-12A',
    'B-14',
    'B-21',
    'B-22',
    'D-01',
    'D-12A',
    'C-001A',
  ];

  it("covers what RERA lists between a range's two ends, never a counted run", () => {
    expect(flatsInRanges('B-012a to B-021', listed)).toEqual({
      selected: ['B-12A', 'B-14', 'B-21'],
      unread: [],
    });
    expect(flatsInRanges('B-009 to B-012', listed).selected).toEqual([
      'B-09',
      'B-10',
      'B-11',
      'B-12',
    ]);
  });

  it('ignores leading zeros, keeps a letter after the number, and takes single homes', () => {
    expect(flatsInRanges('D-001 to D-012, C-1A', listed).selected.sort()).toEqual([
      'C-001A',
      'D-01',
    ]);
    expect(flatsInRanges('D-10 to D-32', listed).selected).toEqual(['D-12A']);
  });

  it('names a part it cannot read, and covers nothing for it', () => {
    expect(flatsInRanges('B-009 to C-002, villas 1-4', listed)).toEqual({
      selected: [],
      unread: ['B-009 to C-002', 'villas 1-4'],
    });
  });
  it('reads homes printed without a block, as RERA lists them for Swati Senor and Vaikunth', () => {
    const swati = ['201', '202', '203', '301', '1803', '1901'];
    expect(flatsInRanges('201', swati)).toEqual({
      selected: ['201'],
      unread: [],
    });
    const vaikunth = ['1', '12', '12A', '14', '31'];
    expect(flatsInRanges('1, 12A, 14', vaikunth).selected).toEqual(['1', '12A', '14']);
  });

  it('takes a run of floors as one flat on each floor, never the flats between', () => {
    // Maruti Aatman prints "A 101 - 901": the 01 flat of block A, floors 1 to 9.
    const aatman = ['A-101', 'A-102', 'A-201', 'A-202', 'A-901', 'A-1001', 'B-101'];
    expect(flatsInRanges('A 101 - 901', aatman).selected).toEqual(['A-101', 'A-201', 'A-901']);
    // RERA's own "203 to 1803" for Swati Senor.
    const swati = ['203', '302', '303', '1802', '1803', '1903'];
    expect(flatsInRanges('203 to 1803', swati).selected).toEqual(['203', '303', '1803']);
  });

  it('finds a home printed without a block in every block RERA lists it', () => {
    // Riviera Select's penthouse is printed "1901"; RERA lists A1901 and B1901.
    const riviera = ['A1802', 'A1901', 'B1802', 'B1901'];
    expect(flatsInRanges('1901', riviera).selected).toEqual(['A1901', 'B1901']);
    // A tower printed with a colon keeps to its tower.
    expect(flatsInRanges('A: 1802, B: 1901', riviera).selected).toEqual(['A1802', 'B1901']);
    // A printed block still keeps to its block.
    expect(flatsInRanges('A 1802', riviera).selected).toEqual(['A1802']);
  });
});

describe('homes printed with no block, in a unit type whose name states its blocks', () => {
  // Shaligram Luxuria (2026-10-20): every block numbers its flats 101 to 1302.
  const block = (name: string, carpetAreaSqm: number, flats: string[]): RegulatorCarpetGroup => ({
    block: name,
    carpetAreaSqm,
    flatCount: flats.length,
    firstFlat: flats[0],
    lastFlat: flats[flats.length - 1],
    flats,
  });
  const groups = [
    block('A', 197.13, ['A-101', 'A-102', 'A-201', 'A-202']),
    block('B', 197.13, ['B-101', 'B-102', 'B-201', 'B-202']),
    block('C', 175.39, ['C-101', 'C-102', 'C-201', 'C-202']),
    block('D', 175.39, ['D-101', 'D-102', 'D-201', 'D-202']),
  ];

  it('keeps to the blocks the name states', () => {
    const { rows } = compareCarpetAreas(groups, [
      {
        variantName: 'Block A & B - 4 BHK',
        unitNumbers: '101 TO 201, 102 TO 202',
      },
      {
        variantName: 'Block C & D - 4 BHK',
        unitNumbers: '101 TO 201, 102 TO 202',
      },
    ]);
    expect(rows[0]).toMatchObject({
      reraSqft: groupSqft(groups[0]),
      reraMaxSqft: null,
      registeredHomes: 8,
    });
    expect(rows[1]).toMatchObject({
      reraSqft: groupSqft(groups[2]),
      reraMaxSqft: null,
      registeredHomes: 8,
    });
  });
});

describe('compareCarpetAreas with the homes a unit type covers (schema v40)', () => {
  // GujRERA's records for two of The North Park's five registrations.
  const group = (phase: string, carpetAreaSqm: number, flats: string[]): RegulatorCarpetGroup => ({
    block: flats[0].slice(0, 1),
    carpetAreaSqm,
    flatCount: flats.length,
    firstFlat: flats[0],
    lastFlat: flats[flats.length - 1],
    flats,
    phase,
  });
  const phase6 = 'North Park (Phase-6)';
  const phase23 = 'North Park (Phase-2 And 3)';
  const groups = [
    group(phase6, 565.17, ['B-01', 'B-02', 'B-03', 'B-04', 'B-05', 'B-06', 'B-07', 'B-08']),
    group(phase6, 37.67, ['A-09', 'A-10', 'A-12', 'A-14', 'A-15', 'A-16']),
    group(phase6, 680.97, ['A-01', 'A-02', 'A-03', 'A-12A']),
    group(phase6, 444.83, ['A-04']),
    group(phase6, 673.77, ['A-05']),
    group(phase23, 679.74, ['A-22']),
    group(phase23, 680.97, ['A-23', 'A-32', 'A-35']),
    group(phase23, 755.62, ['A-24']),
    group(phase23, 591.48, ['A-31']),
    group(phase23, 526.41, ['A-33']),
    group(phase23, 843.65, ['A-34']),
  ];

  it('gives one figure when every registered home states it, and counts them', () => {
    const { rows, proposedVariants } = compareCarpetAreas(groups, [
      { variantName: '5 BHK Modern Style 1', unitNumbers: 'B-001 to B-008' },
    ]);
    expect(rows[0]).toMatchObject({
      how: 'unit_numbers',
      reraSqft: groupSqft(groups[0]),
      reraMaxSqft: null,
      registeredHomes: 8,
      status: 'not_held',
    });
    expect(rows[0].note).toMatch(
      /RERA registers 8 of the homes this unit type covers \(B-001 to B-008\), under North Park \(Phase-6\)/,
    );
    expect(proposedVariants?.[0]).toMatchObject({
      areas: [{ basis: 'carpet', areaSqft: groupSqft(groups[0]) }],
    });
  });

  it('gives the range across phases, and holds back a figure no such home can have', () => {
    const { rows, proposedVariants } = compareCarpetAreas(groups, [
      {
        variantName: '6 BHK Classic Style 1',
        unitNumbers: 'A-001 to A-005, A-012 to A-016, A-022 to A-025, A-031 to A-035',
      },
    ]);
    const [row] = rows;
    expect(row.reraSqft).toBe(groupSqft(groups[3])); // A-04, 444.83 m²
    expect(row.reraMaxSqft).toBe(groupSqft(groups[10])); // A-34, 843.65 m²
    expect(row.registeredHomes).toBe(18);
    expect(row.note).toMatch(/under North Park \(Phase-6\), North Park \(Phase-2 And 3\)/);
    expect(row.note).toMatch(
      /Held back for a look: A-12 \(405\.48 sq ft, North Park \(Phase-6\)\), A-14/,
    );
    expect(proposedVariants?.[0]).toMatchObject({
      areas: [
        {
          basis: 'carpet',
          areaSqft: groupSqft(groups[3]),
          areaMaxSqft: groupSqft(groups[10]),
        },
      ],
    });
  });

  it('calls a held range the same once taken', () => {
    const [first] = compareCarpetAreas(groups, [
      {
        variantName: '6 BHK Classic Style 1',
        unitNumbers: 'A-001 to A-005, A-022 to A-025, A-031 to A-035',
      },
    ]).proposedVariants!;
    const { rows, proposedVariants } = compareCarpetAreas(groups, [first]);
    expect(rows[0].status).toBe('same');
    expect(proposedVariants).toBeNull();
  });

  it('offers nothing, in words, when RERA lists none of the homes', () => {
    const { rows } = compareCarpetAreas(groups, [
      { variantName: '4 BHK Modern Style 1', unitNumbers: 'E-17 to E-39' },
    ]);
    expect(rows[0]).toMatchObject({ reraSqft: null, status: 'unmatched' });
    expect(rows[0].note).toMatch(/RERA lists none of the homes/);
  });
});

describe('a project whose RERA flats carry no block letter (The Capstone, 2026-10-18)', () => {
  const group = (
    sqm: number,
    balconySqm: number,
    flats: number,
    first: string,
    last: string,
  ): RegulatorCarpetGroup => ({
    block: null,
    carpetAreaSqm: sqm,
    flatCount: flats,
    firstFlat: first,
    lastFlat: last,
    exclusiveAreaMinSqm: balconySqm,
    exclusiveAreaMaxSqm: balconySqm,
  });
  // As the RERA tab listed them: 2,408, 2,408, 2,413, 4,269 and 4,312 sq ft.
  const groups = [
    group(223.71, 17.56, 68, '201', '1802'),
    group(223.71, 34.19, 4, '101', '102'),
    group(224.17, 15.98, 72, '101', '1802'),
    group(396.6, 67.26, 4, '1901', '1902'),
    group(400.6, 55.93, 4, '1901', '1902'),
  ];
  const type = (variantName: string, rooms: number) => ({
    variantName,
    dimensions: { rooms: [{ name: 'Rooms', areaSqft: rooms }] },
  });

  it('reads a list of blocks from a name', () => {
    expect(blocksNamedIn('Typical 4 BHK Type 1 - Block A & B')).toEqual(['A', 'B']);
    expect(blocksNamedIn('Blocks A, B and C - 3 BHK')).toEqual(['A', 'B', 'C']);
    expect(blockNamedIn('Typical 4 BHK Type 1 - Block A & B')).toBeNull();
  });

  it("offers RERA's figure by the rooms, not 'no flats in block A'", () => {
    const { rows } = compareCarpetAreas(groups, [
      type('Typical 4 BHK Type 1 - Block A & B', 2261),
      type('Typical 4 BHK Type 2 - Block C & D', 2285),
    ]);
    for (const row of rows) {
      expect(row.how).toBe('rooms');
      // 2,408 and 2,413 are one figure within RERA's own differences; the one
      // most flats state is offered, and the two types are told they share it.
      expect(Math.round(row.reraSqft ?? 0)).toBe(2413);
      expect(row.note).not.toMatch(/no flats in block/);
      expect(row.note).toMatch(/the same figure/);
    }
  });
});

describe('with no block named and balconies that do not decide, the rooms do (2026-10-25)', () => {
  // RERA's groups for the project whose 2 BHK Type B was offered nothing: 670 and
  // 849 sq ft both carry 24 sq ft of balcony, so only the rooms can choose.
  const sqm = (sqft: number) => Math.round((sqft / 10.7639) * 100) / 100;
  const group = (
    block: string,
    sqft: number,
    balcony: number,
    flatCount: number,
    firstFlat: string,
    lastFlat = firstFlat,
  ): RegulatorCarpetGroup => ({
    block,
    carpetAreaSqm: sqm(sqft),
    exclusiveAreaMinSqm: sqm(balcony),
    exclusiveAreaMaxSqm: sqm(balcony),
    flatCount,
    firstFlat,
    lastFlat,
  });
  const groups = [
    group('C', 670, 556, 1, 'C-101'),
    group('B', 670, 24, 30, 'B102', 'C103'),
    group('B', 670, 31, 3, 'B101', 'C104'),
    group('B', 849, 24, 78, 'B202', 'C1404'),
    group('A', 862, 24, 52, 'A201', 'A1404'),
    group('A', 862, 1417, 1, 'A101'),
    group('D', 867, 24, 105, 'D104', 'E1404'),
  ];
  const twoBhk = (rooms: number, balcony: number | null) => ({
    variantName: '2 BHK Type B',
    dimensions: {
      rooms: [{ name: 'Rooms', areaSqft: rooms }],
      ...(balcony === null ? {} : { balconies: [{ name: 'Balcony', areaSqft: balcony }] }),
    },
  });

  it('offers the figure the rooms sit just under, by a clear margin, labelled to be checked', () => {
    for (const balcony of [null, 24]) {
      const [row] = compareCarpetAreas(groups, [twoBhk(659, balcony)]).rows;
      expect(row.reraSqft).toBe(groupSqft(groups[1]));
      expect(row.how).toBe('rooms');
      // Of the three 670 sq ft groups, the one with the most flats.
      expect(row.groupLabel).toContain('B102');
      expect(row.note).toMatch(/across the project/);
      expect(row.note).toMatch(/98% of it/);
      expect(row.note).toMatch(/Check it against the brochure/);
    }
  });

  it('offers nothing when the rooms come to more than the nearest figure', () => {
    // With a foyer counted, 751 sq ft: over 670, and 849, 862 and 867 too close
    // together to choose by rooms.
    const [row] = compareCarpetAreas(groups, [twoBhk(751, 24)]).rows;
    expect(row.reraSqft).toBeNull();
    const [over] = compareCarpetAreas(groups, [twoBhk(690, 24)]).rows;
    expect(over.reraSqft).toBeNull();
    expect(over.note).toMatch(/nothing in this unit type's name/);
  });

  it('leaves a home on several levels to stronger evidence', () => {
    // A level its rooms missed would land a duplex on a smaller flat.
    for (const variantName of [
      '4 BHK Duplex (Lower + Upper Floor Plan)',
      '3 BHK Penthouse',
      'Type B - Lower & Upper Level',
    ]) {
      const [row] = compareCarpetAreas(groups, [{ ...twoBhk(659, 24), variantName }]).rows;
      expect(row.reraSqft).toBeNull();
      expect(row.note).toMatch(/nothing in this unit type's name/);
    }
  });

  it('offers nothing when the rooms are far under the nearest figure', () => {
    const [row] = compareCarpetAreas(groups, [twoBhk(540, null)]).rows;
    expect(row.reraSqft).toBeNull();
  });

  it('offers nothing when the measured balconies point clearly at another figure', () => {
    // 1,000 sq ft of terraces: B-201 (849) and E-101 (900) have exactly that,
    // too alike for the rooms and balconies together to choose between; the
    // nearest 670 sq ft flat has 556 (C-101).
    const [row] = compareCarpetAreas(
      [...groups, group('B', 849, 1000, 1, 'B201'), group('E', 900, 1000, 1, 'E101')],
      [twoBhk(659, 1000)],
    ).rows;
    expect(row.reraSqft).toBeNull();
    expect(row.note).toMatch(/balconies \(1,000 sq ft\) point at another figure/);
  });
});

describe("keeping a unit type's own carpet area over RERA's (owner, 2026-10-25)", () => {
  const types = [
    variant('Block A - 3rd Floor Unit (301 & 302)', 3980.44),
    variant('Block B - 3rd Floor Unit (301 & 302)', 3515.72),
  ];

  it("still shows RERA's figure, but leaves a kept type unchanged and changes the rest", () => {
    const { rows, proposedVariants } = compareCarpetAreas(KIMANA, types, {
      keep: ['Block B - 3rd Floor Unit (301 & 302)'],
    });
    expect(rows.map((row) => row.reraSqft)).toEqual([3977.7, 2984.4]);
    expect(rows.map((row) => row.kept)).toEqual([false, true]);
    expect(proposedVariants?.[0].areas).toEqual([{ basis: 'carpet', areaSqft: 3977.7 }]);
    // Nothing was held, so the rooms total stands in, marked as an estimate
    // (owner, 2026-11-02): kept does not leave a blank.
    expect(proposedVariants?.[1].areas).toEqual([
      { basis: 'carpet', areaSqft: 3516, estimated: true },
    ]);
  });

  it('proposes nothing when every offered figure is kept and held, and ignores a name it does not know', () => {
    const held = [
      variant('Block A - 3rd Floor Unit (301 & 302)', 3980.44, 3900),
      variant('Block B - 3rd Floor Unit (301 & 302)', 3515.72, 2900),
    ];
    const { rows, proposedVariants } = compareCarpetAreas(KIMANA, held, {
      keep: [held[0].variantName, held[1].variantName, 'No such type'],
    });
    expect(rows.every((row) => row.kept)).toBe(true);
    expect(proposedVariants).toBeNull();
  });

  it('saves the rooms total for a kept type that holds nothing, and says so', () => {
    const { rows, proposedVariants } = compareCarpetAreas(KIMANA, types, {
      keep: [types[0].variantName, types[1].variantName],
    });
    expect(rows.map((row) => row.estimateFromRooms)).toEqual([true, true]);
    expect(rows[0].note).toMatch(/rooms total \(3,980 sq ft\) is saved/);
    expect(proposedVariants?.map((v) => v.areas)).toEqual([
      [{ basis: 'carpet', areaSqft: 3980, estimated: true }],
      [{ basis: 'carpet', areaSqft: 3516, estimated: true }],
    ]);
  });

  it('saves the rooms total for a type RERA matches nothing to', () => {
    const { rows, proposedVariants } = compareCarpetAreas(KIMANA, [
      variant('Clubhouse suite', 500),
    ]);
    expect(rows[0].reraSqft).toBeNull();
    expect(rows[0].estimateFromRooms).toBe(true);
    expect(proposedVariants?.[0].areas).toEqual([
      { basis: 'carpet', areaSqft: 500, estimated: true },
    ]);
  });

  it('leaves a type with no room sizes and no figure as it is', () => {
    const { rows, proposedVariants } = compareCarpetAreas(KIMANA, [
      variant('Clubhouse suite', null),
    ]);
    expect(rows[0].estimateFromRooms).toBe(false);
    expect(proposedVariants).toBeNull();
  });

  it('marks nothing kept where RERA would change nothing', () => {
    const [row] = compareCarpetAreas(KIMANA, [variant('Block A - 3rd', 3980, 3977.7)], {
      keep: ['Block A - 3rd'],
    }).rows;
    expect(row.status).toBe('same');
    expect(row.kept).toBe(false);
  });
});

describe('no rooms-only choice between figures closer than the rooms are read (Trident Experia, 2026-10-25)', () => {
  const sqm = (sqft: number) => Math.round((sqft / 10.7639) * 100) / 100;
  const group = (
    block: string,
    sqft: number,
    balcony: number,
    flatCount: number,
    firstFlat: string,
    lastFlat = firstFlat,
  ): RegulatorCarpetGroup => ({
    block,
    carpetAreaSqm: sqm(sqft),
    exclusiveAreaMinSqm: sqm(balcony),
    exclusiveAreaMaxSqm: sqm(balcony),
    flatCount,
    firstFlat,
    lastFlat,
  });
  // RERA's list as the review screen showed it.
  const groups = [
    group('A', 446, 1330, 1, 'A-1401'),
    group('A', 855, 64, 24, 'A-203', 'A-1304'),
    group('A', 855, 223, 1, 'A-104'),
    group('A', 868, 64, 24, 'A-201', 'A-1302'),
    group('A', 868, 144, 1, 'A-101'),
    group('B', 446, 1330, 1, 'B-1401'),
    group('B', 855, 64, 24, 'B-203', 'B-1304'),
    group('B', 868, 64, 24, 'B-201', 'B-1302'),
  ];
  const unit = (variantName: string, rooms: number) => ({
    variantName,
    dimensions: { rooms: [{ name: 'Rooms', areaSqft: rooms }] },
  });

  it('offers neither 855 nor 868 sq ft to rooms of 841 to 843', () => {
    const { rows } = compareCarpetAreas(groups, [
      unit('3 BHK - UNIT A', 843),
      unit('3 BHK - UNIT C', 842),
      unit('3 BHK - UNIT D', 841),
    ]);
    for (const row of rows) {
      expect(row.reraSqft).toBeNull();
      expect(row.note).toMatch(/855 and 868 sq ft are too close together/);
    }
  });
});

describe('duplexes and penthouses (Z Luxuria, 2026-11-02)', () => {
  const sqm = (sqft: number) => sqft / 10.7639;
  const group = (sqft: number, balcony: number, flats: string[]): RegulatorCarpetGroup => ({
    block: null,
    carpetAreaSqm: Math.round(sqm(sqft) * 100) / 100,
    exclusiveAreaMinSqm: Math.round(sqm(balcony) * 100) / 100,
    exclusiveAreaMaxSqm: Math.round(sqm(balcony) * 100) / 100,
    flatCount: flats.length,
    firstFlat: flats[0],
    lastFlat: flats[flats.length - 1],
    flats,
  });
  const THIRD = group(2521, 269, ['301', '302']);
  const MID = group(2521, 94, ['401', '402', '901', '902']);
  const EIGHTEENTH = group(2521, 243, ['1801', '1802']);
  const PENTHOUSE = group(3836, 997, ['3201', '3202']);
  const DUPLEX = group(4601, 198, ['3001', '3002']);
  const groups = [THIRD, MID, EIGHTEENTH, PENTHOUSE, DUPLEX];

  it('reads the floors a name prints', () => {
    expect(floorsNamedIn('7 BHK Duplex Plan (30th Floor)')).toEqual({
      from: 30,
      to: 30,
    });
    expect(floorsNamedIn('4 BHK Typical Unit Plan (4th to 9th Floor)')).toEqual({ from: 4, to: 9 });
    expect(floorsNamedIn('5 BHK Duplex Unit, Floor 28 and 29, Block B')).toEqual({
      from: 28,
      to: 29,
    });
    expect(floorsNamedIn('5 BHK Triplex, Floor 30, 31 and 32')).toEqual({
      from: 30,
      to: 32,
    });
    expect(floorsNamedIn('6 BHK Penthouse')).toBeNull();
  });

  it('takes the flats on the floor in the name over a same-sized group elsewhere', () => {
    const [row] = compareCarpetAreas(groups, [
      variant('4 BHK Unit Plan (3rd Floor)', 2421, 2521),
    ]).rows;
    expect(row.groupLabel).toMatch(/301 to 302/);
    expect(row.note).toMatch(/floor 3/);
  });

  it('offers a duplex the figure on its floor, not the penthouse figure its rooms are nearer', () => {
    const [row] = compareCarpetAreas(groups, [
      variant('7 BHK with Lifestyle Room Duplex Plan (30th Floor)', 4095),
    ]).rows;
    expect(row.reraSqft).toBeCloseTo(4601, 0);
    expect(row.note).toMatch(/floor 30/);
  });

  it('does not offer a duplex, by its rooms alone, the figure a penthouse states', () => {
    const [, duplex] = compareCarpetAreas(groups, [
      variant('6 BHK with Lifestyle Room Penthouse', 3503, groupSqft(PENTHOUSE)),
      variant('7 BHK Duplex Plan', 4095),
    ]).rows;
    expect(duplex.reraSqft).toBeCloseTo(4601, 0);
    expect(duplex.note).toMatch(/another kind of home/);
  });
});

describe('balcony and terrace across homes that state different areas (Blue Bell, owner 2026-11-07)', () => {
  const SQM = 10.7639;
  const group = (balcony: number, flats: string[]): RegulatorCarpetGroup => ({
    block: 'C',
    carpetAreaSqm: Math.round((671 / SQM) * 100) / 100,
    exclusiveAreaMinSqm: Math.round((balcony / SQM) * 100) / 100,
    exclusiveAreaMaxSqm: Math.round((balcony / SQM) * 100) / 100,
    flatCount: flats.length,
    firstFlat: flats[0],
    lastFlat: flats[flats.length - 1],
    flats,
  });
  const variant = {
    variantName: '2 BHK Block C',
    unitNumbers: 'C-104-1404',
    areas: [{ basis: 'carpet', areaSqft: 651, estimated: true }],
  };

  it("writes the figure most homes state, the typical floors', and names the others", () => {
    const groups = [group(70, ['C-204', 'C-304', 'C-404', 'C-504']), group(154, ['C-104'])];
    const result = compareCarpetAreas(groups, [variant]);
    const proposed = result.proposedVariants?.[0] as {
      areas: { basis: string; areaSqft: number }[];
    };
    expect(proposed.areas.find((a) => a.basis === 'balcony')?.areaSqft).toBeCloseTo(70, 0);
    expect(result.rows[0].note).toMatch(
      /Balcony and terrace: 69\.\d+ sq ft, the figure 4 of the 5 homes state \(the typical floors\)\. The others state 15\d(\.\d+)? sq ft \(1 home\)/,
    );
  });

  it('writes none when two figures tie for most homes', () => {
    const groups = [group(70, ['C-204', 'C-304']), group(154, ['C-404', 'C-504'])];
    const proposed = compareCarpetAreas(groups, [variant]).proposedVariants?.[0] as {
      areas: { basis: string }[];
    };
    expect(proposed.areas.some((a) => a.basis === 'balcony')).toBe(false);
  });
});

describe('homesCovered: printed numbers as positions on a floor (owner, 2026-11-16)', () => {
  // The Crown's RERA list: flats 01 to 04 on floors 1 to 11 in each block, and
  // the 12th floor's four penthouses, labelled.
  const crown = ['A', 'B', 'C'].flatMap((block) => [
    ...Array.from({ length: 11 }, (_, i) =>
      [1, 2, 3, 4].map((n) => `${block}-${(i + 1) * 100 + n}`),
    ).flat(),
    ...[1, 2, 3, 4].map((n) => `${block}-${1200 + n} (PENTHOUSE)`),
  ]);

  it("reads a penthouse's key-plan number as the top floor's flat at that position", () => {
    const covered = homesCovered('A-104, C-104', 'Block A & C Pent House (Unit 104)', crown);
    expect(covered.reading).toBe('top_floor');
    expect(covered.selected.sort()).toEqual(['A-1204 (PENTHOUSE)', 'C-1204 (PENTHOUSE)']);
  });

  it("leaves a typical flat's numbers as printed", () => {
    expect(homesCovered('A-104, C-104', 'Block A & C', crown)).toMatchObject({
      reading: 'as_printed',
      selected: ['A-104', 'C-104'],
    });
  });

  it("repeats a single-level home's numbers on every floor its name prints", () => {
    const flats = ['E', 'F'].flatMap((block) =>
      Array.from({ length: 22 }, (_, i) => `${block}-${(i + 1) * 100 + 4}`),
    );
    const covered = homesCovered(
      'E-204, F-204',
      'Blocks E & F Unit 204 (2nd to 22nd floor)',
      flats,
    );
    expect(covered.reading).toBe('floors_named');
    expect(covered.selected).toHaveLength(42);
    expect(covered.selected).not.toContain('E-104');
  });

  it('never reads the floors a penthouse names as a run: they are its levels', () => {
    const flats = ['A-2001', 'A-2002', 'A-2101', 'A-2102'];
    expect(
      homesCovered(
        'A-2001',
        'Lower & Upper Penthouse, Block A & B, Units 2001 & 2002, 20th and 21st floor',
        flats,
      ),
    ).toMatchObject({ reading: 'as_printed', selected: ['A-2001'] });
  });

  it("gives The Crown's penthouse RERA's 12th-floor figure, and its typical flat the 104", () => {
    const sqm = (flat: string) =>
      flat.includes('PENTHOUSE')
        ? flat.startsWith('B')
          ? 325.94
          : 329.46
        : flat.startsWith('B')
          ? 206.1
          : 209.87;
    const groups = groupCarpetAreas(
      crown.map((flatNumber) => ({
        flatNumber,
        carpetAreaSqm: sqm(flatNumber),
      })),
    );
    const { rows } = compareCarpetAreas(groups, [
      {
        variantName: 'Block A & C Pent House (Unit 104)',
        unitNumbers: 'A-104, C-104',
      },
      { variantName: 'Block B Pent House (Unit 101)', unitNumbers: 'B-101' },
      { variantName: 'Block A & C', unitNumbers: 'A-104, C-104' },
      { variantName: 'Block B', unitNumbers: 'B-101' },
    ]);
    const figure = (name: string) =>
      Math.round(rows.find((row) => row.variantName === name)?.reraSqft ?? 0);
    expect(figure('Block A & C Pent House (Unit 104)')).toBe(3546);
    expect(figure('Block B Pent House (Unit 101)')).toBe(3508);
    expect(figure('Block A & C')).toBe(2259);
    expect(figure('Block B')).toBe(2218);
  });
});
