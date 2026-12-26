import { describe, expect, it } from 'vitest';
import { isTimeToOffer } from './offer';

const now = Date.parse('2026-12-26T10:00:00Z');

describe('when the questions are offered', () => {
  it('waits a minute, or for three projects', () => {
    expect(isTimeToOffer(30, 0, null, now)).toBe(false);
    expect(isTimeToOffer(60, 0, null, now)).toBe(true);
    expect(isTimeToOffer(2, 3, null, now)).toBe(false);
    expect(isTimeToOffer(5, 3, null, now)).toBe(true);
  });

  it('is not offered again for 30 days', () => {
    expect(isTimeToOffer(600, 5, '2026-12-01T10:00:00Z', now)).toBe(false);
    expect(isTimeToOffer(600, 5, '2026-11-01T10:00:00Z', now)).toBe(true);
  });
});
