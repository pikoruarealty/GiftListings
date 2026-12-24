import { describe, expect, it } from 'vitest';
import { insideSez } from './sez';

describe('the SEZ line from the master plan', () => {
  // Positions from OpenStreetMap, which played no part in placing the line.
  it('has the SEZ towers inside it and the DTA ones outside', () => {
    const sez = [
      { lat: 23.16325, lng: 72.67897 }, // Hiranandani Signature, block 13
      { lat: 23.16281, lng: 72.68105 }, // Brigade tower, block 14
      { lat: 23.16203, lng: 72.68241 }, // Pragya, block 15
    ];
    const dta = [
      { lat: 23.16472, lng: 72.68016 }, // GIFT One, block 56
      { lat: 23.16302, lng: 72.6873 }, // World Trade Center, block 51
      { lat: 23.15335, lng: 72.68558 }, // the metro station
    ];
    expect(sez.map(insideSez)).toEqual([true, true, true]);
    expect(dta.map(insideSez)).toEqual([false, false, false]);
  });
});
