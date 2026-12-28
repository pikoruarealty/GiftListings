import { describe, expect, it } from 'vitest';
import { LINES } from '@/i18n/lines';
import type { Mode } from '@/data/types';
import { english } from '@/i18n/key';
import { searchExample } from './example';
import { parseSentence } from './parse';

const vocabulary = { blocks: [], developers: [], projects: [] };

/** The sentence inside the quotes. */
const sentence = (line: string) => /“(.+)”/.exec(line)![1]!;

/** The example in every language it is shown in. */
const examples = (mode: Mode) => {
  const line = LINES.find((l) => l[0] === searchExample(mode, english));
  return line!.map(sentence);
};

describe('the search box example', () => {
  it('is read as homes by size, place and budget', () => {
    for (const text of examples('residential')) {
      const found = parseSentence(text, vocabulary);
      expect([text, found.rest]).toEqual([text, []]);
      expect(found).toMatchObject({
        mode: 'residential',
        bedrooms: [3],
        maxPriceInr: 20_000_000,
        near: { name: 'GIFT City Club' },
      });
    }
  });

  it('is read as an office of a size near a place', () => {
    for (const text of examples('commercial')) {
      const found = parseSentence(text, vocabulary);
      expect([text, found.rest]).toEqual([text, []]);
      expect(found).toMatchObject({
        mode: 'commercial',
        kinds: ['office'],
        minAreaSqft: 4250,
        maxAreaSqft: 5750,
        near: { name: 'GIFT City Club' },
      });
    }
  });
});
