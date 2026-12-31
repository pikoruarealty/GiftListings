import type { NewsItem } from '../types';

/** Headlines about GIFT City that are on the site. Server only (see data/index.ts). */
export interface NewsRepository {
  /** The newest first, from the last three months. */
  list(part: NewsItem['part']): Promise<NewsItem[]>;
  hasAny(): Promise<boolean>;
}
