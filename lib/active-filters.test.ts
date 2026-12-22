import { describe, expect, it } from 'vitest';
import { activeFilters, clearedParams } from './active-filters';
import { parseListingsParams } from './listings-params';

const names = {
  blocks: [{ slug: 'block-41-zone-4', name: 'Block 41, Zone 4' }],
  developers: [],
  amenities: [],
  destinations: [],
};

describe('active filters', () => {
  const params = parseListingsParams({
    bedrooms: '2,3',
    block: 'block-41-zone-4',
    minPrice: '10000000',
    sort: 'newest',
  });

  it('lists each choice and removes only that one', () => {
    const list = activeFilters(params, names);
    expect(list.map((f) => f.label)).toEqual(['2 BHK', '3 BHK', 'From ₹1 Cr', 'Block 41, Zone 4']);
    expect(list[0].href).toContain('bedrooms=3');
    expect(list[0].href).toContain('block=block-41-zone-4');
    expect(list[2].href).not.toContain('minPrice');
    expect(list[2].href).toContain('sort=newest');
  });

  it('clears every filter but keeps mode and sort', () => {
    const cleared = clearedParams({ ...params, mode: 'commercial' });
    expect(activeFilters(cleared, names)).toEqual([]);
    expect(cleared).toMatchObject({ mode: 'commercial', sort: 'newest' });
  });
});
