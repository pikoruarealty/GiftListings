import { describe, expect, it } from 'vitest';
import type { Configuration } from '@/data/types';
import {
  listedUnits,
  minMax,
  monthlyLine,
  projectHeadline,
  sizesLeft,
  unitGroup,
  unitTitle,
  unitTypesOf,
  unitTypesText,
} from './project';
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

  it('sums up the unit types in one short line', () => {
    const office: Unit = { ...retail, unitKind: 'office', label: 'Office suite' };
    expect(unitTypesText(unitTypesOf([flat(3), flat(2), flat(3)]))).toBe('2, 3 BHK');
    expect(unitTypesText(unitTypesOf([retail, office, office]))).toBe('Shops, Offices');
    expect(unitTypesText(unitTypesOf([office, flat(1)]))).toBe('1 BHK, Offices');
  });

  it('gives a card one monthly line: rent in Residential, lease in Commercial', () => {
    const mixed = {
      offerModes: ['buy', 'rent', 'lease'] as const,
      monthly: {
        rent: { minInr: 22_000, maxInr: 26_000 },
        lease: { minInr: 50_000, maxInr: 62_000 },
      },
    };
    const project = { ...mixed, offerModes: [...mixed.offerModes] };
    expect(monthlyLine(project, 'residential')).toMatch(/^Rent ₹22,000/);
    expect(monthlyLine(project, 'commercial')).toMatch(/^Lease ₹50,000/);
    expect(monthlyLine({ offerModes: ['buy'], monthly: {} }, 'residential')).toBeNull();
  });

  it('ignores missing numbers', () => {
    expect(minMax([null, 3, 1])).toEqual({ min: 1, max: 3 });
    expect(minMax([null])).toEqual({ min: null, max: null });
  });
});

describe('what the project page lists', () => {
  const home = (label: string, bedrooms: number | null = null, plan: string | null = null) => ({
    unitKind: 'apartment' as const,
    label,
    bedrooms,
    floorPlanMediaId: plan,
  });

  it('leaves out only homes known by size alone', () => {
    const units = [
      home('2 BHK', 2),
      home('Studio'),
      home('Apartment'),
      home('400 sq ft home'),
      home('Apartment', null, 'drawn'),
      home('Apartment', null, 'gone'),
      { unitKind: 'office' as const, label: 'Office', bedrooms: null, floorPlanMediaId: null },
    ];
    const { listed, unlisted } = listedUnits(units, new Set(['drawn']));
    expect(listed).toEqual([units[0], units[1], units[4], units[6]]);
    expect(unlisted).toEqual([units[2], units[3], units[5]]);
  });

  it('says each size left out where there are few, else the range', () => {
    const size = (carpetAreaSqft: number, carpetAreaMaxSqft: number | null = null) => ({
      carpetAreaSqft,
      carpetAreaMaxSqft,
    });
    expect(sizesLeft([size(1239), size(332), size(332)])).toEqual({ each: [332, 1239] });
    expect(sizesLeft([size(500), size(700), size(600), size(400)])).toEqual({ min: 400, max: 700 });
    expect(sizesLeft([size(400, 450)])).toEqual({ min: 400, max: 450 });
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
