import { describe, expect, it } from 'vitest';
import { developerName, plotOf, properName, toBuilding } from './occupancy';

const row = {
  _id: 'a',
  buildingname: 'HIRANANDANI SIGNATURE',
  buildingfootprint: '13b',
  blockdetails: '13',
  buildingzone: 'SEZ',
  buildingType: 'commercial',
  developmentStatus: 'Operational',
  isActive: true,
};
const detail = {
  data: {
    developer: { name: 'EXAMPLE DEVELOPERS', phone: '9000000000', email: 'a@example.test' },
    units: [
      { ownername: 'Someone', floorno: '3', unitarea: '1,200', occupancystatus: 'Vacant' },
      { ownername: 'Else', floorno: '4', unitarea: '1', occupancystatus: 'Occupied' },
    ],
  },
};

describe('the GIFT City building list', () => {
  it('reads named fields only: no occupant, phone or email comes through', () => {
    const out = toBuilding(row, detail);
    expect(out.units).toEqual([{ floor: '3', areaSqft: 1200, vacant: true }]);
    expect(out.name).toBe('Hiranandani Signature');
    expect(out.plot).toBe('13B');
    expect(JSON.stringify(out)).not.toMatch(/Someone|9000000000|example\.test/);
  });

  it('tidies names', () => {
    expect([properName('LIC'), properName('GIFT One Tower')]).toEqual(['LIC', 'GIFT One Tower']);
    expect(developerName('SAVVY REALTY CREATORS LLP 15C1')).toBe('Savvy Realty Creators LLP');
  });

  it('finds the plot an address names', () => {
    expect(
      [
        'BLOCK-15/A, GIFT SEZ',
        'Block No. 14F, GIFT SEZ',
        'Block No.35 (building footprint 35B)',
        'PLOT NO - 25B & 25C',
        'NA',
      ].map(plotOf),
    ).toEqual(['15A', '14F', '35B', '25B', null]);
  });
});
