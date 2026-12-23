import { describe, expect, it } from 'vitest';
import { nextAttribution, readAttribution } from './attribution';

const site = 'https://example.test';
const ad = readAttribution(`${site}/?utm_source=meta&utm_campaign=a`, 'https://ads.example/');
const plain = readAttribution(`${site}/projects/x`, `${site}/`);
const DAY = 24 * 60 * 60_000;

describe('campaign attribution', () => {
  it('reads the tags and an outside referrer, not our own pages', () => {
    expect(ad).toMatchObject({ utmSource: 'meta', utmCampaign: 'a' });
    expect(ad.referrer).toBe('https://ads.example/');
    expect(plain.referrer).toBeUndefined();
  });

  it('keeps the campaign while the visitor moves around', () => {
    const held = nextAttribution(null, ad, 0);
    expect(nextAttribution(held, plain, DAY).attribution).toEqual(ad);
  });

  it('takes a newer campaign, and forgets an old one', () => {
    const held = nextAttribution(null, ad, 0);
    const other = readAttribution(`${site}/?utm_source=google`, '');
    expect(nextAttribution(held, other, DAY).attribution).toEqual(other);
    expect(nextAttribution(held, plain, 31 * DAY).attribution).toEqual(plain);
  });
});
