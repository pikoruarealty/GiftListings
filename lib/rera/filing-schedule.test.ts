import { describe, expect, it } from 'vitest';
import { cycleOf, filingState, nextLookOn, type LastRead } from './filing-schedule';

const read = (over: Partial<LastRead> = {}): LastRead => ({
  quarter: 'Q-7',
  filedOn: '2026-10-05',
  periodEndsOn: '2026-09-30',
  checkedOn: '2026-10-25',
  complete: true,
  ...over,
});

describe('cycleOf', () => {
  it('turns to a quarter ten days after it ends', () => {
    expect(cycleOf('2027-01-09')).toEqual({
      quarterEnd: '2026-09-30',
      opensOn: '2026-10-10',
      nextOpensOn: '2027-01-10',
    });
    expect(cycleOf('2027-01-10').quarterEnd).toBe('2026-12-31');
    expect(cycleOf('2027-04-10').quarterEnd).toBe('2027-03-31');
  });
});

describe('nextLookOn', () => {
  it('reads what was never read', () => {
    expect(nextLookOn(null, '2026-12-29')).toBe('2026-12-29');
  });

  it('waits for the next quarter once this one is in', () => {
    expect(nextLookOn(read(), '2026-12-29')).toBe('2027-01-10');
  });

  it('looks once more after the time to revise a return', () => {
    expect(nextLookOn(read({ checkedOn: '2026-10-10' }), '2026-10-11')).toBe('2026-10-25');
  });

  it('does not let a look for corrections push back the next quarter', () => {
    const late = read({ filedOn: '2027-01-05', checkedOn: '2027-01-06' });
    expect(nextLookOn(late, '2027-01-07')).toBe('2027-01-10');
  });

  it('keeps looking every two days for a return that is not in', () => {
    expect(nextLookOn(read(), '2027-01-10')).toBe('2027-01-10');
    expect(nextLookOn(read({ checkedOn: '2027-01-10' }), '2027-01-10')).toBe('2027-01-12');
  });

  it('slows to weekly after two months', () => {
    expect(nextLookOn(read({ checkedOn: '2027-03-09' }), '2027-03-09')).toBe('2027-03-11');
    expect(nextLookOn(read({ checkedOn: '2027-03-11' }), '2027-03-11')).toBe('2027-03-18');
  });

  it('starts over with the next quarter for one still behind', () => {
    const behind = read({ periodEndsOn: '2024-03-31', checkedOn: '2027-04-08' });
    expect(nextLookOn(behind, '2027-04-10')).toBe('2027-04-10');
  });

  it('keeps trying a return that was held or came without values', () => {
    const held = read({ complete: false, checkedOn: '2026-10-10' });
    expect(nextLookOn(held, '2026-10-11')).toBe('2026-10-12');
  });

  it('looks once a quarter for one silent for over a year', () => {
    const silent = read({ filedOn: '2024-04-20', periodEndsOn: '2024-03-31' });
    expect(filingState(silent, '2026-12-29')).toBe('stopped');
    expect(nextLookOn(silent, '2026-12-29')).toBe('2027-01-10');
  });

  it('gives a finished project’s last return the same look for corrections', () => {
    const done = read({ quarter: 'Q-E', checkedOn: '2026-10-10' });
    expect(nextLookOn(done, '2026-10-11')).toBe('2026-10-25');
  });

  it('looks at a finished project once a quarter', () => {
    const done = read({ quarter: 'Q-E', periodEndsOn: null, checkedOn: '2026-12-29' });
    expect(filingState(done, '2027-01-09')).toBe('final');
    expect(nextLookOn(done, '2026-12-29')).toBe('2027-01-10');
    expect(nextLookOn(done, '2027-01-10')).toBe('2027-01-10');
  });
});
