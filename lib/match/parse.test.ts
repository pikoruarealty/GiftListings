import { describe, expect, it } from 'vitest';
import { foundSomething, normalise, parseSentence, type Vocabulary } from './parse';

const vocabulary: Vocabulary = {
  blocks: [
    { slug: 'block-41-zone-4', blockNo: 41 },
    { slug: 'block-46-zone-4', blockNo: 46 },
  ],
  developers: [
    { slug: 'sobha', name: 'SOBHA Limited' },
    { slug: 'shilp-a', name: 'Shilp Infraprojects Private Limited' },
    { slug: 'waystar-a', name: 'Waystar Properties LLP' },
    { slug: 'waystar-b', name: 'Waystar Realty Private Limited' },
  ],
  projects: ['SOBHA Dream Heights', 'WTC Towers'],
};
const read = (text: string) => parseSentence(text, vocabulary);

describe('English sentences', () => {
  it('reads the example in the brief', () => {
    const u = read('3 bhk near metro under 1.5 cr with pool');
    expect(u).toMatchObject({
      mode: 'residential',
      bedrooms: [3],
      maxMetroKm: 1,
      maxPriceInr: 15_000_000,
      features: ['pool'],
      rest: [],
    });
    expect(u.minPriceInr).toBeUndefined();
  });

  it('reads ranges, two sizes of home and a stage', () => {
    expect(read('2 or 3 BHK flat between 80 lakh and 1.2 crore, ready to move')).toMatchObject({
      bedrooms: [2, 3],
      minPriceInr: 8_000_000,
      maxPriceInr: 12_000_000,
      stages: ['ready_to_move'],
      rest: [],
    });
    expect(read('office 1 to 2 cr')).toMatchObject({
      mode: 'commercial',
      kinds: ['office'],
      minPriceInr: 10_000_000,
      maxPriceInr: 20_000_000,
    });
  });

  it('reads a minimum budget', () => {
    expect(read('homes above 2 cr').minPriceInr).toBe(20_000_000);
    expect(read('2 cr plus penthouse')).toMatchObject({
      minPriceInr: 20_000_000,
      kinds: ['penthouse'],
    });
  });

  it('takes a small figure as monthly rent, and calls it lease for an office', () => {
    expect(read('2bhk under 40k')).toMatchObject({ offer: 'rent', maxPriceInr: 40_000 });
    expect(read('office on rent upto 2 lakh per month')).toMatchObject({
      offer: 'lease',
      maxPriceInr: 200_000,
      rest: [],
    });
  });

  it('reads sizes in any unit', () => {
    for (const spelled of ['square ft', 'sq. ft.', 'sqfeet', 'square feet']) {
      expect(read(`20000 ${spelled}`)).toMatchObject({
        minAreaSqft: 17000,
        maxAreaSqft: 23000,
        rest: [],
      });
    }
    expect(read('office above 2000 sq ft')).toMatchObject({ minAreaSqft: 2000, rest: [] });
    expect(read('shop 1000-1500 sqft')).toMatchObject({ minAreaSqft: 1000, maxAreaSqft: 1500 });
    expect(read('flat of 100 sq m')).toMatchObject({ minAreaSqft: 915, maxAreaSqft: 1237 });
  });

  it('reads places, blocks, years and developers', () => {
    expect(read('flat within 500 m of metro in block 41')).toMatchObject({
      maxMetroKm: 0.5,
      blockSlugs: ['block-41-zone-4'],
      rest: [],
    });
    expect(read('near gift one, possession by 2027')).toMatchObject({
      near: { name: 'GIFT One Tower' },
      possessionYear: 2027,
    });
    expect(read('sobha flats in gift city')).toMatchObject({ developerSlug: 'sobha', rest: [] });
    // Two developers share the word, so it names neither.
    expect(read('waystar flats').developerSlug).toBeUndefined();
  });

  it('keeps a project named in full', () => {
    expect(read('3 bhk in Sobha Dream Heights')).toMatchObject({
      projectName: 'SOBHA Dream Heights',
      bedrooms: [3],
      rest: [],
    });
  });

  it('does not switch on what was turned down', () => {
    const u = read('3 bhk without pool');
    expect(u.features).toEqual([]);
    expect(u.skipped).toEqual(['without pool']);
  });

  it('reports the words it cannot explain', () => {
    expect(read('sunny corner 3 bhk').rest).toEqual(['sunny', 'corner']);
    expect(foundSomething(read('dream heights'))).toBe(false);
    expect(read('block 99').blockSlugs).toEqual([]);
  });
});

describe('Hindi and Gujarati', () => {
  it('reads Hindi', () => {
    expect(read('मेट्रो के पास 3 बीएचके फ़्लैट डेढ़ करोड़ तक, स्विमिंग पूल के साथ')).toMatchObject({
      mode: 'residential',
      bedrooms: [3],
      maxMetroKm: 1,
      maxPriceInr: 15_000_000,
      features: ['pool'],
      rest: [],
    });
  });

  it('reads Gujarati', () => {
    expect(read('મેટ્રો પાસે ૩ બીએચકે ફ્લેટ દોઢ કરોડ સુધી, જિમ સાથે')).toMatchObject({
      mode: 'residential',
      bedrooms: [3],
      maxMetroKm: 1,
      maxPriceInr: 15_000_000,
      features: ['gym'],
      rest: [],
    });
  });

  it('reads Hindi typed in English letters', () => {
    expect(read('mujhe metro ke paas teen bhk chahiye dhai crore ke andar')).toMatchObject({
      bedrooms: [3],
      maxMetroKm: 1,
      maxPriceInr: 25_000_000,
      rest: [],
    });
    expect(read('office kiraye par chahiye').offer).toBe('lease');
  });

  it('reads Gujarati typed in English letters', () => {
    expect(read('mane be bhk flat joie chhe 80 lakh sudhi ma')).toMatchObject({
      bedrooms: [2],
      maxPriceInr: 8_000_000,
      rest: [],
    });
    expect(read('tran bhk bhade')).toMatchObject({ bedrooms: [3], offer: 'rent' });
  });

  it('reads quarters and halves', () => {
    expect(read('sava crore flat').maxPriceInr).toBe(12_500_000);
    expect(read('साढ़े तीन करोड़ का घर').maxPriceInr).toBe(35_000_000);
  });
});

describe('normalise', () => {
  it('gives one spelling', () => {
    expect(normalise('₹1,50,00,000  3BHK')).toBe('15000000 3 bhk');
    expect(normalise('करोड़')).toBe(normalise('करोड'));
  });
});
