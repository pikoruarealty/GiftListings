import { describe, expect, it } from 'vitest';
import { listingsHref, parseListingsParams, toProjectQuery } from './listings-params';

describe('listing URL params', () => {
  it('defaults to residential, relevance, page 1', () => {
    const p = parseListingsParams({});
    expect(p).toMatchObject({
      mode: 'residential',
      sort: 'relevance',
      page: 1,
      stages: [],
      bedrooms: [],
    });
  });
  it('drops values that do not belong (SEZ in residential, lease in residential, junk)', () => {
    const p = parseListingsParams({
      zone: 'sez',
      offer: 'lease',
      stage: 'bogus,new_launch',
      bedrooms: 'x,3',
    });
    expect(p.zone).toBeUndefined();
    expect(p.offer).toBeUndefined();
    expect(p.stages).toEqual(['new_launch']);
    expect(p.bedrooms).toEqual([3]);
  });
  it('keeps SEZ and lease in commercial', () => {
    const p = parseListingsParams({ mode: 'commercial', zone: 'sez', offer: 'lease' });
    expect(p.zone).toBe('sez');
    expect(p.offer).toBe('lease');
  });
  it('round-trips to a clean URL', () => {
    const p = parseListingsParams({ mode: 'commercial', zone: 'dta', sort: 'price_asc' });
    expect(listingsHref(p)).toBe('/listings?mode=commercial&zone=dta&sort=price_asc');
    expect(listingsHref(p, { zone: undefined })).toBe('/listings?mode=commercial&sort=price_asc');
    expect(listingsHref(parseListingsParams({}))).toBe('/listings');
  });
  it('builds a repository query', () => {
    const q = toProjectQuery(parseListingsParams({ stage: 'new_launch', minPrice: '5000000' }));
    expect(q).toMatchObject({
      mode: 'residential',
      stages: ['new_launch'],
      priceMinInr: 5_000_000,
      pageSize: 12,
    });
  });
});

describe('extended filters', () => {
  it('round-trips blocks, area, amenities and commute', () => {
    const p = parseListingsParams({
      block: 'block-41-zone-4,block-45-zone-4',
      minArea: '500',
      possession: '2028',
      amenity: 'a,b',
      rera: '1',
      commuteTo: '23.15335,72.68558',
      commuteName: 'GIFT City Metro Station',
      commuteBy: 'teleport',
      commuteMax: '30',
    });
    expect(p.blockSlugs).toHaveLength(2);
    expect(p.commute).toEqual({
      to: { name: 'GIFT City Metro Station', lat: 23.15335, lng: 72.68558 },
      travelMode: 'drive',
      maxMinutes: 30,
    });
    // Outside the area routes are asked for, or not a point at all.
    for (const commuteTo of ['51.5,-0.12', '23.1', 'gift-metro', '23.1,72.6,1']) {
      expect(parseListingsParams({ commuteTo }).commute).toBeUndefined();
    }
    expect(
      parseListingsParams(Object.fromEntries(new URL(listingsHref(p), 'http://x').searchParams)),
    ).toEqual(p);
    expect(toProjectQuery(p)).toMatchObject({
      areaMinSqft: 500,
      possessionBy: '2028-12-31',
      amenityIds: ['a', 'b'],
      reraOnly: true,
    });
  });
});
