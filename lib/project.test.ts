import { describe, expect, it } from 'vitest';
import type { Configuration } from '@/data/types';
import { minMax, projectHeadline, unitGroup, unitTitle } from './project';
import { projectPageMode } from './rules/mode';

type Unit = Pick<Configuration, 'unitKind' | 'label' | 'bedrooms' | 'offerModes'>;
const flat = (beds: number): Unit => ({
  unitKind: 'apartment',
  label: `${beds} BHK`,
  bedrooms: beds,
  offerModes: ['buy', 'rent'],
});
const retail: Unit = {
  unitKind: 'retail_showroom',
  label: 'Ground floor retail',
  bedrooms: null,
  offerModes: ['buy', 'lease'],
};

describe('unit wording', () => {
  it('names a chip group and a card title', () => {
    expect(unitGroup(flat(2))).toBe('2 BHK');
    expect(unitGroup(retail)).toBe('Retail');
    expect(unitTitle(flat(3))).toBe('3 BHK Apartment');
    expect(unitTitle(retail)).toBe('Ground floor retail');
  });

  it('builds a headline from the unit types', () => {
    expect(projectHeadline([flat(3), flat(2)], 'Block 41, Zone 4')).toBe(
      '2 and 3 BHK apartments for sale or rent in Block 41, Zone 4',
    );
    expect(projectHeadline([retail], 'Block 53, Zone 5')).toBe(
      'Retail spaces for sale or lease in Block 53, Zone 5',
    );
  });

  it('ignores missing numbers', () => {
    expect(minMax([null, 3, 1])).toEqual({ min: 1, max: 3 });
    expect(minMax([null])).toEqual({ min: null, max: null });
  });
});

describe('project page mode (gates SEZ/DTA wording)', () => {
  it('keeps mixed-use projects residential unless the visitor came from Commercial', () => {
    expect(projectPageMode('mixed')).toBe('residential');
    expect(projectPageMode('mixed', 'commercial')).toBe('commercial');
    expect(projectPageMode('commercial')).toBe('commercial');
    expect(projectPageMode('residential', 'commercial')).toBe('residential');
  });
});
