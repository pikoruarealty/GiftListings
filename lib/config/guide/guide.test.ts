import { describe, expect, it } from 'vitest';
import { calculatorBySlug } from '@/lib/calc';
import { bannedWord } from '@/lib/rules/wording';
import { GUIDE, parseBody, visibleGuide } from '.';

const LANGUAGES = ['en', 'hi', 'gu'] as const;
/** The kinds of block and their sizes: the same in every language, or something was left out. */
const shape = (body: string) =>
  parseBody(body).map((b) => ('items' in b ? `${b.kind}:${b.items.length}` : b.kind));

describe('the guide', () => {
  it('has one page per id, each with a source', () => {
    expect(new Set(GUIDE.map((e) => e.id)).size).toBe(GUIDE.length);
    for (const entry of GUIDE) {
      expect(entry.sources.length, entry.id).toBeGreaterThan(0);
      for (const slug of entry.calculators ?? []) expect(calculatorBySlug(slug)).toBeDefined();
    }
  });

  it('says more than a paragraph on every topic, alike in all three languages', () => {
    for (const entry of GUIDE) {
      expect(shape(entry.body.en).length, entry.id).toBeGreaterThan(3);
      for (const language of LANGUAGES) {
        expect(entry.term[language] && entry.summary[language], entry.id).toBeTruthy();
        expect(shape(entry.body[language]), `${entry.id} ${language}`).toEqual(
          shape(entry.body.en),
        );
      }
    }
  });

  it('never makes a claim the site bars; only tax explainers name a tax', () => {
    for (const entry of GUIDE) {
      const words = LANGUAGES.flatMap((l) => [entry.term[l], entry.summary[l], entry.body[l]]);
      const rest = words.join('\n').replace(/\bGST\b|stamp dut(?:y|ies)/gi, '');
      expect(bannedWord(...(entry.group === 'tax' ? [rest] : words)), entry.id).toBeNull();
    }
  });

  it('keeps tax explainers off the live site until someone qualified has read them', () => {
    const tax = GUIDE.filter((e) => e.group === 'tax');
    expect(tax.length).toBeGreaterThan(0);
    for (const entry of tax) expect(entry.review, entry.id).toBeDefined();
    expect(visibleGuide(true).filter((e) => e.review === 'needed')).toEqual([]);
    expect(visibleGuide(false)).toHaveLength(GUIDE.length);
  });

  it('reads headings and both kinds of list', () => {
    expect(parseBody('A\n\n## B\n- c\n- d\n\n1. e\n2. f')).toEqual([
      { kind: 'paragraph', text: 'A' },
      { kind: 'heading', text: 'B' },
      { kind: 'list', items: ['c', 'd'] },
      { kind: 'steps', items: ['e', 'f'] },
    ]);
  });
});
