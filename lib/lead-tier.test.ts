import { describe, expect, it } from 'vitest';
import { tierOf, type TierLead } from './lead-tier';

const NOW = new Date('2026-12-30T12:00:00Z');
const lead = (over: Partial<TierLead> = {}): TierLead => ({
  kind: 'brochure',
  status: 'new',
  createdAt: '2026-12-29T12:00:00Z',
  projectSlug: 'regalia',
  ...over,
});

describe('tierOf', () => {
  it('is Early for a brochure alone', () => {
    expect(tierOf([lead()], null, NOW).tier).toBe('early');
  });

  it.each([
    ['a site visit', lead({ kind: null, status: 'requested' })],
    ['a quotation', lead({ kind: 'quotation' })],
    ['a virtual tour', lead({ kind: 'virtual_tour' })],
  ])('is Hot for %s asked recently', (what, asked) => {
    const ranked = tierOf([asked], null, NOW);
    expect(ranked.tier).toBe('hot');
    expect(ranked.reasons[0]).toBe(`Asked for ${what} in the last 30 days`);
  });

  it('cools an old request to Warm', () => {
    const old = lead({ kind: 'quotation', createdAt: '2026-10-01T00:00:00Z' });
    expect(tierOf([old], null, NOW).tier).toBe('warm');
  });

  it('ignores a request taken back or closed as not wanted', () => {
    const gone = [
      lead({ kind: 'quotation', status: 'cancelled' }),
      lead({ kind: null, status: 'closed_lost' }),
    ];
    expect(tierOf(gone, null, NOW).tier).toBe('early');
  });

  it('is Warm for prices opened, and Hot once they keep coming back', () => {
    const priced = [lead({ kind: 'price_details' })];
    expect(tierOf(priced, null, NOW).tier).toBe('warm');
    expect(tierOf(priced, { days: 3, projects: [], taps: 0 }, NOW).tier).toBe('hot');
  });

  it('gives browsing as reasons for Warm, never Hot on its own', () => {
    const seen = { days: 5, projects: [{ name: 'Regalia', views: 4 }], taps: 1 };
    expect(tierOf([lead()], seen, NOW)).toEqual({
      tier: 'warm',
      reasons: [
        'Came on 5 separate days in the last 30',
        'Looked at Regalia 4 times',
        'Tapped Call or WhatsApp',
      ],
    });
  });

  it('is Warm for asking about two projects', () => {
    expect(tierOf([lead(), lead({ projectSlug: 'marina' })], null, NOW).tier).toBe('warm');
  });
});
