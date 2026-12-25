import { describe, expect, it } from 'vitest';
import { amenityIconKey } from './amenity-icons';

describe('amenity pictures', () => {
  it.each([
    ['Swimming pool', 'pool'],
    ['Pool table / Foosball table', 'billiards'],
    ['Table tennis room', 'tabletennis'],
    ['Tennis court', 'racket'],
    ['Box cricket pitch', 'cricket'],
    ['Gents toilet', 'toilet'],
    ['Handicap toilet', 'accessible'],
    ['Accessible parking', 'accessible'],
    ['Collaborative spaces', 'work'],
    ['Spa & salon', 'spa'],
    ["Kids' Play Area", 'kids'],
    ['Lawns', 'garden'],
    ['Fire lift', 'fire'],
    ['Service/goods lift', 'lift'],
    ['Café / Restaurant', 'cafe'],
    ['Double-height entrance foyer', 'lobby'],
    ['24x7 security', 'security'],
    ['CCTV surveillance', 'camera'],
    ['16 high speed lifts', 'lift'],
    ['Rock crevice garden', 'garden'],
    ['Open air space', 'garden'],
    ['Open air theatre', 'cinema'],
    ['Smart home features', 'tech'],
    ['Community centre', 'event'],
    ['Something never heard of', 'general'],
  ])('%s is %s', (label, key) => {
    expect(amenityIconKey(label)).toBe(key);
  });
});
