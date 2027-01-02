/** News about GIFT City, as the readers find it (`./sources`) and the job stores it. */

export type NewsSource = 'ifsca' | 'pib' | 'giftcity' | 'propshort' | 'google';

/** The two parts of the news pages: what papers report, and what the government has issued. */
export type NewsPart = 'news' | 'rules';

export interface FoundItem {
  source: NewsSource;
  part: NewsPart;
  /** The source's own id, where it has one that later corrections name. */
  externalId: string | null;
  /** Where the publisher has it. */
  url: string;
  title: string;
  /** PropShort's own short summary. Other sources give none that we may show. */
  summary: string;
  publisher: string;
  /** Only the day the source states. */
  publishedOn: string | null;
  /** Words around the headline: used to judge it, never shown. */
  snippet: string;
  /** Which page, feed or alert named it, as the admin reads it. */
  via: string;
}

/** How far back a first read goes, and how long a story stays on the pages. */
export const NEWS_DAYS = 90;

/** What an item was found through, for the sources that are not an alert of ours. */
export const VIA = {
  ifsca: 'IFSCA website',
  pib: 'PIB feed',
  giftcity: 'GIFT City website',
  propshort: 'PropShort',
} as const;
