import { describe, expect, it } from 'vitest';
import { toSuggestions } from './places';

const feature = (properties: object, coordinates: [number, number] = [72.68, 23.16]) => ({
  geometry: { coordinates },
  properties: { osm_type: 'N', osm_id: 1, ...properties },
});

describe('toSuggestions', () => {
  it('keeps named places, once for each name and whereabouts', () => {
    const found = toSuggestions({
      features: [
        feature({ name: 'Infocity', city: 'Gandhinagar' }),
        feature({ name: 'Infocity', city: 'Gandhinagar', osm_id: 2 }),
        feature({ street: 'No name here' }),
        feature({ name: 'Thaltej', district: 'Thaltej', city: 'Ahmedabad', osm_id: 3 }),
      ],
    });
    expect(found).toEqual([
      { id: 'N1', name: 'Infocity', detail: 'Gandhinagar', lat: 23.16, lng: 72.68 },
      { id: 'N3', name: 'Thaltej', detail: 'Ahmedabad', lat: 23.16, lng: 72.68 },
    ]);
  });

  it('answers an unexpected body with nothing', () => {
    expect(toSuggestions(null)).toEqual([]);
    expect(toSuggestions({ features: [{}] })).toEqual([]);
  });
});
