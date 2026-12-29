import { describe, expect, it } from 'vitest';
import type { InventoryRow, Stage } from '@/data/types';
import { recheckDue, shortlistsOf, totalsOf } from './insights';

const row = (
  name: string,
  stage: Stage,
  total: number,
  booked: number,
  patch: Partial<InventoryRow> = {},
) =>
  ({
    project: { name, stage },
    total,
    booked,
    notBooked: total - booked,
    old: false,
    ...patch,
  }) as InventoryRow;

const listed = (rows: InventoryRow[]) =>
  Object.fromEntries(shortlistsOf(rows).map((l) => [l.key, l.rows.map((r) => r.project.name)]));

describe('shortlists', () => {
  it('puts a project on each list its figures fit, by name', () => {
    expect(
      listed([
        row('Zed', 'ready_to_move', 100, 99),
        row('Ant', 'ready_to_move', 100, 75),
        row('Bee', 'under_construction', 100, 50),
        row('Cat', 'new_launch', 10, 1),
        row('Dot', 'under_construction', 100, 51),
      ]),
    ).toEqual({
      ready: ['Ant', 'Zed'],
      wide_choice: ['Bee', 'Cat'],
    });
  });

  it('leaves out old filings, few units and a list nothing fits', () => {
    expect(
      listed([
        row('Old', 'ready_to_move', 100, 90, { old: true }),
        row('Few', 'ready_to_move', 4, 3),
        row('Full', 'ready_to_move', 20, 20),
      ]),
    ).toEqual({});
  });

  it('counts a unit whose filing does not say as neither', () => {
    expect(listed([row('Gap', 'ready_to_move', 10, 5, { notBooked: 0 })])).toEqual({});
  });
});

describe('a side’s totals', () => {
  it('adds up current filings only, and says the oldest counted', () => {
    expect(
      totalsOf([
        row('A', 'ready_to_move', 10, 4, { filedOn: '2026-10-05' }),
        row('B', 'under_construction', 20, 5, { filedOn: '2026-07-01' }),
        row('Old', 'ready_to_move', 99, 9, { old: true, filedOn: '2020-01-01' }),
      ]),
    ).toEqual({ projects: 2, units: 30, booked: 9, notBooked: 21, filedFrom: '2026-07-01' });
    expect(totalsOf([])).toBeNull();
  });
});

describe('a typed figure', () => {
  it('is due a check after six months', () => {
    expect(recheckDue('2026-07-01', '2026-12-29')).toBe(false);
    expect(recheckDue('2026-06-28', '2026-12-29')).toBe(true);
  });
});
