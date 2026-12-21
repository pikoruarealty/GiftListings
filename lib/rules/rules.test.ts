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
    expect(regZoneTag(sez, 'mixed', 'residential')).toBeNull();
    expect(regZoneTag(dta, 'residential', 'residential')).toBeNull();
  });
  it('never appears on a residential project, even in commercial mode', () => {
    expect(regZoneTag(dta, 'residential', 'commercial')).toBeNull();
  });
  it('always carries its confidence level in commercial mode', () => {
    expect(regZoneTag(sez, 'commercial', 'commercial')).toMatchObject({
      text: 'SEZ · Confirmed',
      subtypeLabel: 'Non-processing area',
    });
    expect(regZoneTag(dta, 'retail', 'commercial')?.text).toBe('DTA · Likely');
  });
  it('shows an unknown zone as Unverified', () => {
    expect(regZoneTag(unknown, 'commercial', 'commercial')?.text).toBe('Zone status · Unverified');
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
  it('the commercial towers card gets the visitor mode, not a hard-coded one', async () => {
    const { readFileSync } = await import('node:fs');
    const src = readFileSync('components/home/commercial-tower-card.tsx', 'utf8');
    expect(src).not.toMatch(/regZoneTag\([^)]*'commercial'\)/);
  });
});
