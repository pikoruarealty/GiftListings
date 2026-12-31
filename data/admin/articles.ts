/** What the admin's article screens read. Server only; the page has passed `requireAdmin`. */
import 'server-only';
import { checkArticle, type Problem } from '@/lib/articles/checks';
import { articleModelOn } from '@/lib/ai/article-writing';
import type { Topic } from '@/lib/articles/topics';
import { articleDeps, proposeTopics, skippedTopics } from '../articles/draft';
import * as store from '../db/articles';
import type { ArticleImage, ArticleSource } from '../types';

export interface AdminArticleLine {
  id: string;
  title: string;
  live: boolean;
  aiDrafted: boolean;
  publishedOn: string | null;
  writtenOn: string;
}

export interface AdminArticle extends AdminArticleLine {
  slug: string;
  summary: string;
  body: string;
  sources: ArticleSource[];
  image: ArticleImage | null;
  material: string;
  problems: Problem[];
}

const line = (row: store.ArticleRow): AdminArticleLine => ({
  id: row.id,
  title: row.title,
  live: row.status === 'published',
  aiDrafted: row.aiDrafted,
  publishedOn: row.publishedOn,
  writtenOn: row.createdAt.toISOString().slice(0, 10),
});

export async function articlesScreen() {
  const [rows, topics, skipped] = await Promise.all([
    store.allArticles(),
    proposeTopics(articleDeps()),
    skippedTopics(),
  ]);
  return {
    articles: rows.map(line),
    // Those drafted by themselves first: the rest are there to be asked for.
    topics: [...topics].sort((a, b) => Number(b.auto) - Number(a.auto)).slice(0, 10) as Topic[],
    skipped: skipped.slice(-5).reverse(),
    modelOn: articleModelOn(),
  };
}

export async function articleForEdit(id: string): Promise<AdminArticle | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [row, all] = await Promise.all([store.getArticle(id), store.allArticles()]);
  if (!row || row.status === 'archived') return null;
  return {
    ...line(row),
    slug: row.slug,
    summary: row.summary,
    body: row.body,
    sources: row.sources,
    image: row.image,
    material: row.material,
    problems: checkArticle(row, {
      material: row.material,
      others: all.filter((a) => a.id !== row.id),
    }),
  };
}
