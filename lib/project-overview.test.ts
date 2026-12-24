import { describe, expect, it } from 'vitest';
import { overviewOf, type OverviewInput } from './project-overview';

const base: OverviewInput = {
  name: 'Example Heights',
  developer: 'Example Developers',
  projectType: 'mixed',
  stage: 'under_construction',
  blockNo: 16,
  zoneNo: 1,
  possessionDate: '2028-03-31',
  totalUnits: 270,
  towers: '2',
  floors: '32',
  units: [
    { unitKind: 'apartment', min: 900, max: null, carpet: true },
    { unitKind: 'apartment', min: 1400, max: null, carpet: true },
    { unitKind: 'retail_showroom', min: 200, max: 500, carpet: true },
  ],
};

describe('a draft description', () => {
  it('states only what the record holds', () => {
    expect(overviewOf(base, '2026-12-24')).toBe(
      'Example Heights is a mixed-use project by Example Developers in Block 16, Zone 1 of GIFT City. ' +
        'It has 2 towers of up to 32 floors, 270 units. ' +
        'Homes of 900 to 1,400 sq ft carpet area, and shops of 200 to 500 sq ft carpet area. ' +
        'Possession is due in Mar 2028.',
    );
  });

  it('leaves out what is missing or past, and never calls an unstated area carpet', () => {
    const text = overviewOf(
      {
        ...base,
        projectType: 'commercial',
        stage: 'ready_to_move',
        towers: undefined,
        floors: undefined,
        totalUnits: null,
        units: [{ unitKind: 'office', min: 474, max: 9000, carpet: false }],
      },
      '2026-12-24',
    );
    expect(text).toContain('Business units of 474 to 9,000 sq ft.');
    expect(text).not.toMatch(/carpet|towers|Possession/);
  });
});
