import { describe, expect, it } from 'vitest';
import type { ProjectSummary, RegZoneConfidence, RegZone } from '@/data/types';
import { blockZoneTag } from './blocks';

const project = (regZone: RegZone, confidence: RegZoneConfidence) =>
  ({
    projectType: 'commercial',
    regZone: { regZone, sezSubtype: null, confidence },
  }) as ProjectSummary;

describe('blockZoneTag', () => {
  it('shows a zone only when every project agrees on it', () => {
    const sez = project('sez', 'confirmed');
    expect(blockZoneTag([sez, sez], 'commercial')?.text).toBe('SEZ');
    expect(blockZoneTag([sez, project('dta', 'confirmed')], 'commercial')).toBeNull();
    expect(blockZoneTag([sez, project('sez', 'likely')], 'commercial')).toBeNull();
  });

  it('says nothing about commercial projects in Residential mode', () => {
    expect(blockZoneTag([project('sez', 'confirmed')], 'residential')).toBeNull();
  });

  it('tags a block of homes only when every one of them is in the SEZ', () => {
    const home = (zone: RegZone) => ({
      ...project(zone, 'confirmed'),
      projectType: 'residential' as const,
    });
    expect(blockZoneTag([home('sez'), home('sez')], 'residential')?.text).toBe('GIFT SEZ');
    expect(blockZoneTag([home('sez'), home('dta')], 'residential')).toBeNull();
  });
});
