import { describe, expect, it } from 'vitest';
import { GIFT_METRO, LANDMARKS } from '@/lib/config/gift-city';
import { CITY_OUTLINE } from './city';

function inside({ lat, lng }: { lat: number; lng: number }) {
  let found = false;
  CITY_OUTLINE.forEach((a, i) => {
    const b = CITY_OUTLINE.at(i - 1)!;
    if (
      a.lat > lat !== b.lat > lat &&
      lng < ((b.lng - a.lng) * (lat - a.lat)) / (b.lat - a.lat) + a.lng
    )
      found = !found;
  });
  return found;
}

describe('GIFT City’s boundary from the master plan', () => {
  // Positions that played no part in placing the line.
  it('holds the metro station and the well-known places, and not the city’s neighbours', () => {
    expect([GIFT_METRO, ...LANDMARKS].filter((p) => !inside(p))).toEqual([]);
    const outside = [
      { lat: 23.1545, lng: 72.6655 }, // across the Sabarmati
      { lat: 23.175, lng: 72.695 }, // north of the city
      { lat: 23.15, lng: 72.7 }, // south east of the city
    ];
    expect(outside.map(inside)).toEqual([false, false, false]);
  });
});
