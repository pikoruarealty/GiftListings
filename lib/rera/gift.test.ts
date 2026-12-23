import { describe, expect, it } from 'vitest';
import { codeOf, hasGiftNumber, inGiftCity, isCode, worthChecking } from './gift';

const GIFT_NO =
  'PR/GJ/GANDHINAGAR/GANDHINAGAR/GIFT Urban Development Authority/MN140AA10040/010101/311230';
const OTHER_NO = 'PR/GJ/GANDHINAGAR/GANDHINAGAR/Others/MAA12149/170823';
const row = (address: string, regNo = OTHER_NO, name = 'Stella') => ({ regNo, name, address });

describe('GIFT City registrations', () => {
  it('keeps plots in GIFT City and drops the neighbours on "GIFT City Road"', () => {
    expect(inGiftCity({ lat: 23.1578, lng: 72.68275 })).toBe(true);
    expect(inGiftCity({ lat: 23.16542, lng: 72.67911 })).toBe(true);
    // Raysan, Randesan and Lavarpur.
    expect(inGiftCity({ lat: 23.15742, lng: 72.65795 })).toBe(false);
    expect(inGiftCity({ lat: 23.18384, lng: 72.65345 })).toBe(false);
    expect(inGiftCity({ lat: 23.18294, lng: 72.70242 })).toBe(false);
  });

  it('looks at anything that could be there', () => {
    expect(hasGiftNumber(GIFT_NO)).toBe(true);
    expect(hasGiftNumber(OTHER_NO)).toBe(false);
    expect(worthChecking(row('NA', GIFT_NO))).toBe(true);
    expect(worthChecking(row('BLOCK NO 25 BUILDING FOOTPRING 25D PIROJPUR'))).toBe(true);
    expect(worthChecking(row('Block No.41H, Zone-04, Road 4A'))).toBe(true);
    expect(worthChecking(row('NA'))).toBe(true);
    expect(worthChecking(row('TP 19, FP 219, Raysan', OTHER_NO, 'Shagun 15'))).toBe(false);
  });

  it('reads the code from a number, GIFT City ones included', () => {
    expect(codeOf(GIFT_NO)).toBe('MN140AA10040');
    expect(codeOf(OTHER_NO)).toBe('MAA12149');
    expect([isCode('CAA10420'), isCode('mn140aa10040'), isCode(OTHER_NO)]).toEqual([
      true,
      true,
      false,
    ]);
  });
});
