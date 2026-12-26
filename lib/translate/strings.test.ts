import { describe, expect, it } from 'vitest';
import { inLanguage, missingFigures, projectStrings, tidyTranslations } from './strings';

const project = {
  name: 'Aurelia',
  addressText: null,
  overview: '2 towers near the metro.',
  highlights: ['Swimming pool', ''],
  specifications: [{ title: 'Flooring', lines: ['Vitrified tiles'] }],
  faqs: [{ question: 'Is there parking?', answer: 'Yes.' }],
  amenities: ['Swimming pool', 'Gym'],
  nearby: ['GIFT City Metro Station', 'Lilavati Hospital'],
};

describe('a project’s words', () => {
  it('lists each once, leaving out places the site already names', () => {
    expect(projectStrings(project).map((s) => [s.kind, s.text])).toEqual([
      ['name', 'Aurelia'],
      ['overview', '2 towers near the metro.'],
      ['highlight', 'Swimming pool'],
      ['specification', 'Flooring'],
      ['specification', 'Vitrified tiles'],
      ['question', 'Is there parking?'],
      ['question', 'Yes.'],
      ['amenity', 'Gym'],
      ['place', 'Lilavati Hospital'],
    ]);
  });

  it('shows English until a translation is there, and drops one whose English changed', () => {
    const saved = tidyTranslations(
      { Gym: { hi: ' जिम ', gu: '' }, 'Old line': { hi: 'पुरानी' }, Yes: { hi: '' } },
      ['Gym', 'Yes'],
    );
    expect(saved).toEqual({ Gym: { hi: 'जिम' } });
    expect(inLanguage(saved, 'Gym', 'hi')).toBe('जिम');
    expect(inLanguage(saved, 'Gym', 'gu')).toBe('Gym');
    expect(inLanguage(undefined, 'Gym', 'hi')).toBe('Gym');
  });

  it('notices a figure a translation lost, whichever digits it uses', () => {
    expect(missingFigures('2 towers, 1.5 km', '२ टावर, 1.5 किमी')).toEqual([]);
    expect(missingFigures('2 towers, 33 floors', '2 ટાવર')).toEqual(['33']);
  });
});
