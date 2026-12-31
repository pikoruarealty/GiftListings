/**
 * What is wrong with an article before it may be published. A `block` stops it; a `figure` needs
 * the person's tick that they checked it; a `note` is advice.
 */
import { alike } from '@/lib/news/text';
import { bannedWord } from '@/lib/rules/wording';
import { wordCount } from './format';

export interface Problem {
  kind: 'block' | 'figure' | 'note';
  text: string;
}

export interface CheckedArticle {
  title: string;
  summary: string;
  body: string;
  sources: { url: string }[];
}

export interface CheckContext {
  /** What the draft was written from; empty for one written by hand. */
  material: string;
  /** Other articles, drafts and published. */
  others: { title: string; body: string }[];
}

/** Trust claims and advice the site never makes. */
const CLAIMS =
  /\b(verified|trusted|guaranteed?|guarantees|assured returns?|risk[- ]free|sure[- ]shot|high returns?|best investment|(?:you|one) should (?:invest|buy|lease)|anyone (?:can|may) (?:buy|own|live))\b/i;

/** The turns of phrase that mark writing as padding. */
const FILLER =
  /\b(in today['’]s [\w-]+ world|ever[- ]evolving|delve|nestled|tapestry|game[- ]changer|testament to|bustling|unlock(?:ing)? the|look no further|in conclusion|it is worth noting|a beacon of|poised to|seamless(?:ly)?|vibrant hub)\b/gi;

/** The same figure however it is punctuated: "1,250" and "1250", "05" and "5". */
const figuresIn = (text: string): string[] =>
  (text.replace(/^\s*\d+[.)]\s/gm, '').match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) =>
    String(Number(n.replace(/,/g, ''))),
  );

/** The share of `text`'s runs of `size` words that `other` also has. */
export function overlap(text: string, other: string, size: number): number {
  const runs = (value: string) => {
    const words = value.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
    return words
      .slice(0, words.length - size + 1)
      .map((_, i) => words.slice(i, i + size).join(' '));
  };
  const mine = runs(text);
  if (!mine.length) return 0;
  const theirs = new Set(runs(other));
  return mine.filter((run) => theirs.has(run)).length / mine.length;
}

export function checkArticle(article: CheckedArticle, context: CheckContext): Problem[] {
  const problems: Problem[] = [];
  const block = (text: string) => problems.push({ kind: 'block', text });
  const note = (text: string) => problems.push({ kind: 'note', text });
  const whole = `${article.title}\n${article.summary}\n${article.body}`;
  const words = wordCount(article.body);

  if (!article.title.trim()) block('It has no title.');
  if (!article.summary.trim()) block('It has no summary.');
  if (words < 120) block(`Only ${words} words: too thin to publish.`);
  else if (words < 250) note(`${words} words: short. Publish only if it says something useful.`);
  if (!article.sources.length) block('Name at least one source.');
  const word = bannedWord(whole);
  if (word) block(`Take out "${word}": the site never says it in its own words.`);
  const claim = CLAIMS.exec(whole)?.[0];
  if (claim) block(`Take out "${claim}": the site makes no trust claims and gives no advice.`);
  if (/https?:\/\/|www\.|\S@\S+\.\w/i.test(article.body)) {
    block('No links or email addresses in the text: add them under sources.');
  }
  if (/(?:\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/.test(article.body)) {
    block('No phone numbers in the text.');
  }
  const twin = context.others.find(
    (o) => alike(o.title, article.title, 3) >= 0.6 || overlap(article.body, o.body, 5) >= 0.2,
  );
  if (twin) block(`Too close to another article: "${twin.title}".`);

  if (context.material) {
    const known = new Set(figuresIn(context.material));
    const unknown = [...new Set(figuresIn(whole))].filter((n) => !known.has(n));
    if (unknown.length) {
      problems.push({
        kind: 'figure',
        text: `Figures not found in what it was written from: ${unknown.join(', ')}.`,
      });
    }
    if (overlap(article.body, context.material, 8) > 0.25) {
      note('Much of it repeats the source word for word: put it in your own words.');
    }
  }
  const filler = [...new Set(whole.match(FILLER)?.map((w) => w.toLowerCase()) ?? [])];
  if (filler.length) note(`Padding phrases to cut: ${filler.join(', ')}.`);
  return problems;
}
