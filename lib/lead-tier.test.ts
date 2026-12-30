import { describe, expect, it } from 'vitest';
import { tierOf, type TierBrowsing, type TierLead } from './lead-tier';

const NOW = new Date('2026-12-30T12:00:00Z');
const lead = (over: Partial<TierLead> = {}): TierLead => ({
  kind: 'brochure',
  status: 'new',
  createdAt: '2026-12-29T12:00:00Z',
  projectSlug: 'regalia',
  ...over,
});
const seen = (over: Partial<TierBrowsing> = {}): TierBrowsing => ({
  days: 1,
  seconds: 0,
  projects: [],
  taps: 0,
  contacts: 0,
  ...over,
});
const views = (n: number) => [{ name: 'Regalia', views: n, seconds: 0 }];

describe('tierOf', () => {
  it('is Early for a brochure alone', () => {
    expect(tierOf([lead()], null, NOW)).toMatchObject({ tier: 'early', points: 1 });
  });

  it('is only Warm for a request with nothing else known, and says why', () => {
    const ranked = tierOf([lead({ kind: 'quotation' })], null, NOW);
    expect(ranked).toMatchObject({ tier: 'warm', points: 5 });
    expect(ranked.reasons).toEqual([
      '+5 Asked for a quotation',
      'No browsing record in the last 30 days: only requests count',
    ]);
  });

  it('is Hot when a request comes with time and return visits', () => {
    const browsing = seen({ seconds: 600, days: 2, projects: views(4) });
    const ranked = tierOf([lead({ kind: 'quotation' })], browsing, NOW);
    expect(ranked).toMatchObject({ tier: 'hot', points: 14 });
    expect(ranked.reasons).toContain('+5 Spent 10m 00s on the site');
  });

  it('can reach Hot on interaction and time, whatever the button was', () => {
    const browsing = seen({ seconds: 1200, days: 3, projects: views(8), taps: 8 });
    expect(tierOf([lead()], browsing, NOW).tier).toBe('hot');
  });

  it('caps each thing, so one habit cannot fill the score', () => {
    const browsing = seen({ seconds: 100_000, days: 40, projects: views(500), taps: 500 });
    expect(tierOf([lead()], browsing, NOW).points).toBe(1 + 8 + 6 + 4 + 4);
  });

  it('counts an old request for less', () => {
    const old = lead({ kind: null, createdAt: '2026-10-01T00:00:00Z' });
    expect(tierOf([old], null, NOW).points).toBe(2);
  });

  it('counts nothing for a request taken back or closed as not wanted', () => {
    const gone = [
      lead({ kind: 'quotation', status: 'cancelled' }),
      lead({ kind: null, status: 'closed_lost' }),
    ];
    expect(tierOf(gone, null, NOW)).toMatchObject({ tier: 'early', points: 0 });
  });

  it('adds for prices opened and more than one project', () => {
    const both = [lead({ kind: 'price_details' }), lead({ projectSlug: 'marina' })];
    expect(tierOf(both, null, NOW)).toMatchObject({ tier: 'warm', points: 5 });
  });
});
