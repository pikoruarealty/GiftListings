import { describe, expect, it } from 'vitest';
import { checklistOf, progressOf, type ChecklistInput } from './admin-checklist';

const empty: ChecklistInput = {
  overview: '',
  registrations: 0,
  exemption: null,
  stage: 'under_construction',
  offers: [],
  units: [],
  photos: 0,
  brochure: false,
  amenities: 0,
  onMap: false,
  details: 0,
};

describe('the listing checklist', () => {
  it('asks for everything on an empty draft, and for bedrooms only where there are homes', () => {
    const items = checklistOf(empty);
    expect(progressOf(items)).toEqual({ done: 0, total: 9 });
    expect(items.filter((i) => i.needed).map((i) => i.key)).toEqual([
      'description',
      'units',
      'rera',
    ]);
    const home = { unitKind: 'apartment' as const, bedrooms: null, priced: false };
    expect(checklistOf({ ...empty, units: [home] }).some((i) => i.key === 'bedrooms')).toBe(true);
  });

  it('ticks what is filled in', () => {
    const items = checklistOf({
      ...empty,
      overview: 'Offices.',
      registrations: 1,
      offers: [['lease']],
      units: [{ unitKind: 'office', bedrooms: null, priced: true }],
      photos: 3,
      brochure: true,
      amenities: 2,
      onMap: true,
      details: 1,
    });
    expect(progressOf(items)).toEqual({ done: 9, total: 9 });
  });
});
