import type { Language } from '../consent';

export type Words = Record<Language, string>;

export interface GuideSource {
  name: string;
  url: string;
}

export type GuideGroup =
  'city' | 'business' | 'buying' | 'investors' | 'tax' | 'running' | 'reference';

export interface GuideEntry {
  /** Also the page's address: /guide/<id>. */
  id: string;
  group: GuideGroup;
  term: Words;
  /** One sentence, for the list of topics and search engines. */
  summary: Words;
  /** Paragraphs, "## " headings, "- " and "1. " lists; see `parseBody`. */
  body: Words;
  /** Where the facts come from. */
  sources: GuideSource[];
  /** Official pages to go to next. */
  links?: GuideSource[];
  /** Calculators that go with the topic, by slug. */
  calculators?: string[];
  /**
   * For tax and regulatory explainers (user, 2026-12-28): 'needed' until a qualified professional
   * has read it, then who and when. While 'needed' it does not show on the live site.
   */
  review?: 'needed' | { by: string; on: string };
  /** The day the sources were read. */
  asOf: string;
}
