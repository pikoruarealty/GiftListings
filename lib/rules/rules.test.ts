import { describe, expect, it } from 'vitest';
import type { RegZoneInfo } from '@/data/types';
import {
  isProjectInMode,
  offerModesForMode,
  parseOfferMode,
  projectTypesForMode,
  regZoneTag,
} from './index';

const sez: RegZoneInfo = { regZone: 'sez', sezSubtype: 'non_processing', confidence: 'confirmed' };
const dta: RegZoneInfo = { regZone: 'dta', sezSubtype: null, confidence: 'likely' };
const unknown: RegZoneInfo = { regZone: 'unknown', sezSubtype: null, confidence: 'unverified' };

describe('mode rule (schema rule 3)', () => {
  it('residential shows residential and mixed', () => {
    expect(projectTypesForMode('residential')).toEqual(['residential', 'mixed']);
    expect(isProjectInMode('retail', 'residential')).toBe(false);
  });
  it('commercial shows commercial, mixed, retail, hospitality', () => {
    for (const t of ['commercial', 'mixed', 'retail', 'hospitality'] as const) {
      expect(isProjectInMode(t, 'commercial')).toBe(true);
    }
    expect(isProjectInMode('residential', 'commercial')).toBe(false);
  });
});

describe('SEZ/DTA tag (schema rule 4)', () => {
  it('never appears in residential mode, even on a mixed project', () => {
    expect(regZoneTag(dta, 'mixed', 'residential')).toBeNull();
    expect(regZoneTag(dta, 'residential', 'residential')).toBeNull();
  });
  it('tells a home in the SEZ so, and says nothing else about zones', () => {
    expect(regZoneTag(sez, 'residential', 'residential')?.text).toBe('GIFT SEZ');
    expect(regZoneTag(sez, 'mixed', 'residential')?.text).toBe('GIFT SEZ');
    expect(regZoneTag(unknown, 'residential', 'residential')).toBeNull();
  });
  it('never says DTA on a residential project, even in commercial mode', () => {
    expect(regZoneTag(dta, 'residential', 'commercial')).toBeNull();
  });
  it('shows a confirmed zone plainly and qualifies anything less', () => {
    expect(regZoneTag(sez, 'commercial', 'commercial')).toMatchObject({
      text: 'SEZ',
      subtypeLabel: 'Non-processing area',
    });
    expect(regZoneTag(dta, 'retail', 'commercial')?.text).toBe('DTA · Likely');
  });
  it('shows an unknown zone as Unverified', () => {
    expect(regZoneTag(unknown, 'commercial', 'commercial')?.text).toBe('SEZ/DTA unverified');
  });
});

describe('offer modes', () => {
  it('offers Buy/Rent for residential and Buy/Lease for commercial', () => {
    expect(offerModesForMode('residential')).toEqual(['buy', 'rent']);
    expect(offerModesForMode('commercial')).toEqual(['buy', 'lease']);
  });
  it('rejects a mode that does not belong to the segment', () => {
    expect(parseOfferMode('lease', 'residential')).toBeUndefined();
    expect(parseOfferMode('rent', 'commercial')).toBeUndefined();
    expect(parseOfferMode('buy', 'commercial')).toBe('buy');
  });
});

describe('home page keeps SEZ/DTA out of Residential mode (regression)', () => {
  // Every card, row, map and list says the place through PlaceText, which must pass the mode on.
  it.each([
    'components/ui/project-facts.tsx',
    'components/ui/project-card.tsx',
    'components/home/building-index.tsx',
    'components/home/city-map.tsx',
    'app/[locale]/(tabs)/page.tsx',
  ])('%s uses the visitor mode, not a hard-coded one', async (file) => {
    const { readFileSync } = await import('node:fs');
    const src = readFileSync(file, 'utf8');
    expect(src).not.toMatch(/regZoneTag\([^)]*'commercial'\)/);
    expect(src).not.toMatch(/mode="commercial"/);
  });
});
