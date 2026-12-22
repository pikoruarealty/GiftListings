import { describe, expect, it } from 'vitest';
import { earliestVisitText, visitDays } from './visit-slots';

/** A moment given as India time on 22 Dec 2026 (a Tuesday). */
const at = (time: string) => new Date(`2026-12-22T${time}:00+05:30`);
const first = (time: string) => visitDays(at(time))[0];

describe('site visit slots', () => {
  it('offers nothing sooner than an hour from now', () => {
    expect(first('10:05').slots[0].time).toBe('11:30');
    expect(first('10:00').slots[0].time).toBe('11:00');
    expect(first('12:31').slots[0].time).toBe('14:00');
  });

  it('starts at opening time when called early', () => {
    expect(first('06:00').slots[0]).toMatchObject({ time: '10:00', label: '10:00 am' });
    expect(first('06:00').label).toBe('Today');
  });

  it('moves to tomorrow once the last slot is too close', () => {
    expect(first('17:00').slots.map((s) => s.time)).toEqual(['18:00']);
    expect(first('17:01')).toMatchObject({ label: 'Tomorrow', date: '2026-12-23' });
  });

  it('names later days and writes India time', () => {
    const later = visitDays(at('09:00'))[2];
    expect(later.label).toBe('Thu, 24 Dec');
    expect(later.slots[0].iso).toBe('2026-12-24T10:00:00+05:30');
  });

  it('uses the India date even when it differs from the UTC date', () => {
    // 01:30 on the 23rd in India is still the 22nd in UTC.
    expect(visitDays(new Date('2026-12-22T20:00:00Z'))[0].date).toBe('2026-12-23');
  });

  it('phrases the earliest time for the button', () => {
    expect(earliestVisitText(at('09:55'))).toBe('today at 11:00 am');
    expect(earliestVisitText(at('22:00'))).toBe('tomorrow at 10:00 am');
  });
});
