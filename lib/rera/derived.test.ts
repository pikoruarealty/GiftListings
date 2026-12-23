import { describe, expect, it } from 'vitest';
import { asKnownLocality, highestFloorOf, localityFromAddress } from './derived';

describe('localityFromAddress', () => {
  const known = ['Bopal', 'South Bopal', 'Ambli', 'Thaltej', 'Shela'];

  it('names the one known locality the address contains, as the catalogue spells it', () => {
    expect(localityFromAddress('Opp. Amrutbaug Party Plot, THALTEJ, Ahmedabad', known)).toBe(
      'Thaltej',
    );
  });

  it('prefers the longer name that contains a shorter one', () => {
    expect(localityFromAddress('Near Club O7, South Bopal, Ahmedabad', known)).toBe('South Bopal');
  });

  it('gives nothing when two places are named, or a name is only part of a word', () => {
    expect(localityFromAddress('Bopal Ambli Road', known)).toBeNull();
    expect(localityFromAddress('Shelaby Avenue', known)).toBeNull();
    expect(localityFromAddress(null, known)).toBeNull();
  });
});

describe('asKnownLocality', () => {
  it("takes the catalogue's spelling when it has the place", () => {
    expect(asKnownLocality('south  bopal', ['South Bopal'])).toBe('South Bopal');
    expect(asKnownLocality('Gota', ['South Bopal'])).toBe('Gota');
  });
});

describe('highestFloorOf', () => {
  const blocks = (...floors: (number | null)[]) => ({
    blocks: floors.map((value) => ({ floors: value })),
  });

  it("takes the filing's block floors first", () => {
    expect(
      highestFloorOf({
        filing: blocks(12, 14),
        towers: [{ floors: 20 }],
      }),
    ).toBe(14);
  });

  it("falls back to the floors the flat numbers give (Atrius's filing states none)", () => {
    expect(
      highestFloorOf({
        filing: blocks(null, null),
        towers: [{ floors: 10 }, { floors: 10 }],
      }),
    ).toBe(10);
  });

  it('is null when neither states one', () => {
    expect(highestFloorOf({ filing: blocks(null) })).toBeNull();
    expect(highestFloorOf({ filing: blocks(), towers: null })).toBeNull();
  });
});
