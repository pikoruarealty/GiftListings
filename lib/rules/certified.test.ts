import { describe, expect, it } from 'vitest';
import { certification, isCertified, type CertificationFacts } from './certified';
import { asOf, projectSources } from './sources';

const TODAY = '2026-12-26';
const unit = { carpetStated: true, offerModes: ['buy' as const], priced: true };
const all: CertificationFacts = {
  reraSynced: ['2026-12-01T10:00:00.000Z'],
  reraExempt: false,
  units: [unit],
  floorPlans: 1,
  hasBrochure: true,
  pictures: 3,
  priceAsOf: '2026-10-01',
  onMap: true,
  zoneConfidence: 'confirmed',
  stage: 'under_construction',
  completionDate: '2028-12-31',
};
const unmet = (facts: CertificationFacts) =>
  certification(facts, TODAY)
    .filter((r) => !r.met)
    .map((r) => r.key);

describe('the GCD Certified stamp', () => {
  it('needs every criterion', () => {
    expect(isCertified(certification(all, TODAY))).toBe(true);
    expect(unmet({ ...all, pictures: 2, hasBrochure: false })).toEqual(['brochure', 'pictures']);
  });

  it('wants every unit type priced and in carpet area', () => {
    expect(unmet({ ...all, units: [unit, { ...unit, priced: false }] })).toEqual(['price']);
    expect(unmet({ ...all, units: [{ ...unit, carpetStated: false }] })).toEqual(['carpet']);
    expect(unmet({ ...all, units: [] })).toEqual(['carpet', 'price']);
  });

  it('lapses when a date goes stale or passes', () => {
    expect(unmet({ ...all, reraSynced: ['2026-09-01T00:00:00.000Z'] })).toEqual(['rera']);
    expect(unmet({ ...all, priceAsOf: '2026-09-01' })).toEqual(['price']);
    expect(unmet({ ...all, completionDate: '2026-12-01' })).toEqual(['completion']);
    expect(unmet({ ...all, completionDate: null, stage: 'ready_to_move' })).toEqual([]);
  });

  it('takes no date from the future, and no registration that was never read', () => {
    expect(unmet({ ...all, priceAsOf: '2027-01-01' })).toEqual(['price']);
    expect(unmet({ ...all, reraSynced: ['2026-12-01T00:00:00.000Z', null] })).toEqual(['rera']);
  });

  it('accepts a stated reason where there is no registration', () => {
    expect(unmet({ ...all, reraSynced: [], reraExempt: true })).toEqual([]);
    expect(unmet({ ...all, reraSynced: [] })).toEqual(['rera']);
  });
});

describe('sources', () => {
  const rera = [{ lastSyncedAt: '2026-12-24T20:00:00.000Z', sourceUrl: null }];
  const price = {
    kind: 'pikorua' as const,
    covers: ['price' as const],
    asOf: '2026-12-20',
    url: null,
  };

  it('adds GujRERA from the date it was read, on India time', () => {
    const list = projectSources([price], rera);
    expect(list.map((s) => [s.kind, s.asOf])).toEqual([
      ['gujrera', '2026-12-25'],
      ['pikorua', '2026-12-20'],
    ]);
  });

  it('never credits GujRERA with a price', () => {
    expect(asOf(projectSources([], rera), 'price')).toBeNull();
    expect(asOf(projectSources([price], rera), 'price')).toBe('2026-12-20');
  });
});
