import { describe, expect, it } from 'vitest';
import {
  createInventorySource,
  doubtsAbout,
  placeOf,
  ratesOf,
  rowsOf,
  unitsOf,
  type FiledRow,
} from './inventory';

/** A row as GujRERA files it, people and all. */
const filed = (flatNo: string, more: Record<string, unknown> = {}) => ({
  blockName: 'A',
  flatNo,
  usage: 'Residential',
  carpetArea: 100,
  status: 'BOOKED',
  unitConsideration: 10_000_000,
  dateOfAgrrement: '2025-04-01T00:00:00.000+0530',
  alloteeName: 'A Buyer',
  mobileNumber: '9999999999',
  kycId: 'ABCDE1234F',
  ...more,
});
const formOf = (...rows: unknown[]) => ({ data: { formThreeAList: rows } });

const row = (number: string, more: Partial<FiledRow> = {}): FiledRow => ({
  block: 'A',
  number,
  usage: 'Residential',
  carpetSqm: 100,
  booked: true,
  valueInr: 10_000_000,
  agreementOn: '2025-04-01',
  ...more,
});

describe('placeOf', () => {
  it('reads the wing and floor from a unit number', () => {
    expect(placeOf('1204')).toEqual({ wing: null, floor: '12' });
    expect(placeOf('B-0513')).toEqual({ wing: 'B', floor: '5' });
    expect(placeOf('T1-201')).toEqual({ wing: 'T1', floor: '2' });
    expect(placeOf('C - 1298')).toEqual({ wing: 'C', floor: '12' });
    expect(placeOf('A1001')).toEqual({ wing: 'A', floor: '10' });
    expect(placeOf('12A06')).toEqual({ wing: null, floor: '12A' });
    expect(placeOf('11F-17')).toEqual({ wing: null, floor: '11' });
    expect(placeOf('GF-08')).toEqual({ wing: null, floor: 'GF' });
    expect(placeOf('604B')).toEqual({ wing: null, floor: '6' });
    expect(placeOf('2212-A')).toEqual({ wing: null, floor: '22' });
    expect(placeOf('04S1')).toEqual({ wing: null, floor: '4' });
    expect(placeOf('FF-07')).toEqual({ wing: null, floor: '1' });
    expect(placeOf('T2-2901 - T2-3001')).toEqual({ wing: 'T2', floor: '29' });
  });

  it('says nothing rather than guess', () => {
    expect(placeOf('SHOP-004').floor).toBeNull();
    expect(placeOf('RESTAURANT001').floor).toBeNull();
    expect(placeOf('PO1-02A')).toEqual({ wing: null, floor: null });
    expect(placeOf('School').floor).toBeNull();
  });
});

describe('rowsOf', () => {
  it('reads named fields only', () => {
    const { rows } = rowsOf(formOf(filed('101')));
    expect(rows).toEqual([
      {
        block: 'A',
        number: '101',
        usage: 'Residential',
        carpetSqm: 100,
        booked: true,
        valueInr: 10_000_000,
        agreementOn: '2025-04-01',
      },
    ]);
    expect(JSON.stringify(rows)).not.toMatch(/Buyer|9999999999|ABCDE/);
  });

  it('counts the rows it cannot read and takes a repeat once', () => {
    const { rows, skipped } = rowsOf(
      formOf(filed('101'), filed('101'), filed(''), filed('102', { carpetArea: 0 })),
    );
    expect(rows).toHaveLength(1);
    expect(skipped).toBe(2);
  });

  it('leaves out a masked value and an impossible year', () => {
    const [masked] = rowsOf(
      formOf(filed('101', { unitConsideration: 'XXXXX', dateOfAgrrement: '1900-01-01' })),
    ).rows;
    expect(masked).toMatchObject({ valueInr: null, agreementOn: null });
  });

  it('reads the day the form itself states', () => {
    const form = { data: { submissionOn: '2026-10-02T15:37:02.416+0530', formThreeAList: [] } };
    expect(rowsOf(form).savedOn).toBe('2026-10-02');
    expect(rowsOf(formOf()).savedOn).toBeNull();
  });
});

describe('unitsOf', () => {
  const floorsOf = (numbers: string[], max: number | null = null) =>
    unitsOf(
      numbers.map((n) => row(n)),
      'residential',
      max,
    ).map((u) => u.floor);

  it('keeps no money on a unit', () => {
    const [unit] = unitsOf([row('101')], 'residential', null);
    expect(Object.keys(unit!).sort()).toEqual([
      'block',
      'booked',
      'carpetSqft',
      'floor',
      'number',
      'unitKind',
      'wing',
    ]);
    expect(unit!.carpetSqft).toBe(1076);
  });

  it('reads a part-floor-home numbering when the usual reading jumps about', () => {
    // Tower part 1 and 2, floors 3 to 7: read as floor + two digits they would be 10 and 20.
    const numbers = [1, 2].flatMap((part) =>
      [3, 4, 5, 6, 7].map((floor) => `A - ${part}0${floor}3`),
    );
    expect(floorsOf(numbers)).toEqual(['3', '4', '5', '6', '7', '3', '4', '5', '6', '7']);
  });

  it('keeps the usual reading when its floors follow on', () => {
    expect(floorsOf(['1001', '1101', '1201', '1301', '1401'])).toEqual([
      '10',
      '11',
      '12',
      '13',
      '14',
    ]);
  });

  it('keeps no floor of a tower that claims floors it does not have', () => {
    expect(floorsOf(['B-101', 'B-201', 'B-9901'], 20)).toEqual([null, null, null]);
  });
});

describe('ratesOf', () => {
  const five = (more: Partial<FiledRow>) => [1, 2, 3, 4, 5].map((i) => row(`10${i}`, more));

  it('gives the middle rate of a year and of the estimate, never for under five units', () => {
    const rows = [
      ...five({ agreementOn: '2024-06-01', valueInr: 10_763_900 }),
      ...five({ booked: false, agreementOn: null, valueInr: 21_527_800 }),
      row('901', { agreementOn: '2023-01-01' }),
    ];
    expect(ratesOf(rows, 'residential', '2026-10-05')).toEqual([
      { unitKind: 'apartment', kind: 'booked', year: 2024, units: 5, midPerSqftInr: 10_000 },
      { unitKind: 'apartment', kind: 'estimate', year: null, units: 5, midPerSqftInr: 20_000 },
    ]);
  });

  it('leaves out a booking with no date, or one dated after its filing', () => {
    expect(ratesOf(five({ agreementOn: null }), 'residential', '2026-10-05')).toEqual([]);
    expect(ratesOf(five({ agreementOn: '2026-10-06' }), 'residential', '2026-10-05')).toEqual([]);
  });

  it('leaves out units filed as neither home, office nor shop', () => {
    expect(ratesOf(five({ usage: 'Other' }), 'commercial', '2026-10-05')).toEqual([]);
  });
});

describe('doubtsAbout', () => {
  const before = { filedOn: '2026-07-05', units: 200, booked: 150 };
  const after = { filedOn: '2026-10-05', units: 200, booked: 160, skipped: 0 };

  it('passes an ordinary quarter and a first reading', () => {
    expect(doubtsAbout(before, after)).toEqual([]);
    expect(doubtsAbout(null, after)).toEqual([]);
    expect(doubtsAbout(before, { ...after, savedOn: '2026-09-29' })).toEqual([]);
  });

  it('holds back a unit form dated apart from its return, even the first', () => {
    for (const savedOn of ['2026-10-06', '2026-07-05']) {
      expect(doubtsAbout(null, { ...after, savedOn })[0]).toContain('unit form is dated');
    }
  });

  it('holds back what looks wrong', () => {
    expect(doubtsAbout(before, { ...after, units: 0 })).toEqual(['It lists no units.']);
    expect(doubtsAbout(before, { ...after, units: 100 })[0]).toContain('Units changed');
    expect(doubtsAbout(before, { ...after, booked: 20 })[0]).toContain('Booked units fell');
    expect(doubtsAbout(before, { ...after, skipped: 30 })[0]).toContain('could not be read');
    expect(doubtsAbout(before, { ...after, filedOn: '2026-01-05' })[0]).toContain('filed before');
  });
});

describe('createInventorySource', () => {
  const filing = {
    formOneId: '1',
    formThreeId: '3',
    filedOn: '2026-10-05',
    periodEndsOn: null,
    quarter: 'Q-7',
  };

  it('falls back to each block’s list, with no values, when the whole form fails', async () => {
    const source = createInventorySource(async (path) => {
      if (path.includes('getform-three-byid')) throw new Error('GujRERA answered 500');
      if (path.includes('getfrom-one-byformone-id')) {
        return { data: { formOneAList: [{ blockName: 'A' }] } };
      }
      return { data: [filed('101', { unitConsideration: 'XXXXX' })] };
    }, 0);
    const { rows } = rowsOf(await source.form(filing));
    expect(rows).toMatchObject([{ number: '101', booked: true, valueInr: null }]);
  });
});
