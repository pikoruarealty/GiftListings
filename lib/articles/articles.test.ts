import { describe, expect, it } from 'vitest';
import { readWriting } from '@/lib/ai/article-writing';
import { checkArticle, overlap, type CheckedArticle } from './checks';
import { readCommons } from './commons';
import { blocksOf, slugOf } from './format';
import { topicsFrom, type OfficialItem } from './topics';

const words = (n: number, stem = 'word') => Array.from({ length: n }, (_, i) => `${stem}${i}`);

const article = (body: string, over: Partial<CheckedArticle> = {}): CheckedArticle => ({
  title: 'A new circular for fund managers',
  summary: 'What the circular asks of fund managers in GIFT City.',
  body,
  sources: [{ url: 'https://ifsca.gov.in/a' }],
  ...over,
});
const plain = words(260)
  .join(' ')
  .replace(/\d/g, (d) => 'abcdefghij'[+d]!);
const kinds = (a: CheckedArticle, material = '', others: { title: string; body: string }[] = []) =>
  checkArticle(a, { material, others }).map((p) => p.kind);

describe('checks before publishing', () => {
  it('passes a plain article with a source', () => {
    expect(kinds(article(plain))).toEqual([]);
  });

  it('stops thin text, no source, banned words, trust claims and links', () => {
    expect(kinds(article('Too short.'))).toContain('block');
    expect(kinds(article(plain, { sources: [] }))).toContain('block');
    for (const extra of [
      'The yield is good.',
      'A verified listing.',
      'You should invest now.',
      'Anyone can buy a home here.',
      'See www.example.com.',
      'Call 98765 43210.',
    ]) {
      expect(kinds(article(`${plain} ${extra}`)), extra).toContain('block');
    }
  });

  it('asks a person about figures the material does not have', () => {
    const material = 'Circular dated 29/12/2026 about 1,250 funds.';
    expect(kinds(article(`${plain} On 29 December 2026 it named 1250 funds.`), material)).toEqual(
      [],
    );
    const [problem] = checkArticle(article(`${plain} It covers 40 funds.`), {
      material,
      others: [],
    });
    expect(problem).toMatchObject({ kind: 'figure', text: expect.stringContaining('40') });
    // Written by hand: there is nothing to check against.
    expect(kinds(article(`${plain} It covers 40 funds.`))).toEqual([]);
  });

  it('stops a repeat and notes copying and padding', () => {
    const other = { title: 'Something else entirely here', body: plain };
    expect(kinds(article(plain), '', [other])).toContain('block');
    expect(kinds(article(plain), plain)).toContain('note');
    expect(kinds(article(`${plain} Let us delve in.`))).toContain('note');
    expect(overlap('a b c d e f', 'x a b c y', 3)).toBe(0.25);
  });
});

describe('the text', () => {
  it('reads headings, lists and paragraphs', () => {
    expect(blocksOf('Intro line\ncontinued.\n\n## Head\nAfter.\n\n- one\n- two')).toEqual([
      { type: 'paragraph', text: 'Intro line continued.' },
      { type: 'heading', text: 'Head' },
      { type: 'paragraph', text: 'After.' },
      { type: 'list', items: ['one', 'two'] },
    ]);
  });

  it('makes an address from a title', () => {
    expect(slugOf("IFSCA's New Rule: What it Means!")).toBe('ifsca-s-new-rule-what-it-means');
    expect(slugOf('लेख')).toBe('article');
  });

  it('reads a model’s draft, or its reason for none', () => {
    expect(readWriting('```{"skip": true, "reason": "too narrow"}```')).toEqual({
      skipped: 'too narrow',
    });
    expect(readWriting('{"title":"T","summary":"S","body":"B"}')).toEqual({
      written: { title: 'T', summary: 'S', body: 'B' },
    });
    expect(readWriting('no json')).toBeNull();
  });
});

describe('topics', () => {
  const item = (id: string, publisher: string, publishedOn: string): OfficialItem => ({
    id,
    title: id,
    url: `https://ifsca.gov.in/${id}`,
    publisher,
    publishedOn,
    readOn: publishedOn,
  });
  const titled = (publisher: string, title: string): OfficialItem => ({
    ...item(title, publisher, '2026-12-30'),
  });

  it('drafts by itself only what is about property in GIFT City', () => {
    const auto = (title: string) =>
      topicsFrom([titled('IFSCA · Press Release', title)], null, new Set(), '2026-12-31')[0]!.auto;
    for (const title of [
      'New office space opens in GIFT SEZ',
      'Metro line to GIFT City',
      'University campus approved',
    ]) {
      expect(auto(title), title).toBe(true);
    }
    for (const title of [
      'IFSCA cautions regulated entities on heightened cyber threat environment',
      'Consultation Paper on opening Demat Accounts',
      'Framework for Leasing Activity: GPU equipment',
      'Marketing of IFSC based funds to investors in Luxembourg',
    ]) {
      expect(auto(title), title).toBe(false);
    }
  });

  const items = [
    item('circular', 'IFSCA · Circular', '2026-12-29'),
    item('release', 'IFSCA · Press Release', '2026-12-20'),
    item('rule', 'IFSCA · Regulation', '2026-12-25'),
    item('old', 'IFSCA · Press Release', '2026-10-01'),
  ];

  it('offers new official matter and the quarter’s returns, once each', () => {
    const topics = topicsFrom(items, '2026-10-07', new Set(), '2026-12-31');
    expect(topics.map((t) => t.key)).toEqual(['figures:2026-4', 'news:release', 'news:rule']);
    expect(
      topicsFrom(items, '2026-10-07', new Set(['figures:2026-4', 'news:release']), '2026-12-31'),
    ).toHaveLength(1);
    expect(topicsFrom([], null, new Set(), '2026-12-31')).toEqual([]);
  });
});

describe('pictures from Wikimedia Commons', () => {
  const page = (title: string, licence: string, artist: string) => ({
    title,
    imageinfo: [
      {
        thumburl: `https://upload.wikimedia.org/${title}`,
        descriptionurl: 'https://commons.wikimedia.org/wiki/x',
        extmetadata: { LicenseShortName: { value: licence }, Artist: { value: artist } },
      },
    ],
  });

  it('keeps only those free to use with credit', () => {
    const found = readCommons({
      query: {
        pages: {
          1: page('a', 'CC BY-SA 4.0', '<a href="x">Asha</a>'),
          2: page('b', 'CC BY-NC 2.0', 'Someone'),
          3: page('c', 'CC BY-ND 4.0', 'Someone'),
          4: page('d', 'CC BY 4.0', ''),
          5: page('e', 'CC0', ''),
          6: page('f', 'Fair use', 'Someone'),
        },
      },
    });
    expect(found.map((p) => [p.title, p.credit])).toEqual([
      ['a', 'Asha'],
      ['e', 'Wikimedia Commons'],
    ]);
  });
});
