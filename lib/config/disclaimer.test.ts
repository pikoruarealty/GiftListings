import { describe, expect, it } from 'vitest';
import { disclaimerIn } from './disclaimer';

const lines = (language: 'en' | 'hi' | 'gu') =>
  disclaimerIn(language).flatMap((s) => [
    ...(s.heading ? [s.heading] : []),
    ...(s.text ?? []),
    ...(s.list ?? []),
  ]);

describe('disclaimer', () => {
  it('says each line in all three languages', () => {
    expect(lines('en').every((l) => l.trim())).toBe(true);
    // A line left in English, or in the other script, is a missed translation.
    expect(lines('hi').filter((l) => !/\p{Script=Devanagari}/u.test(l))).toEqual([]);
    expect(lines('gu').filter((l) => !/\p{Script=Gujarati}/u.test(l))).toEqual([]);
  });

  it('says it is not investment advice', () => {
    expect(lines('en')).toContain('Not investment advice');
  });
});
