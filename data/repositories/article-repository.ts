import type { Article, ArticleCard } from '../types';

/** Published articles. Server only (see data/index.ts). */
export interface ArticleRepository {
  /** The newest first. */
  list(): Promise<ArticleCard[]>;
  get(slug: string): Promise<Article | null>;
}
