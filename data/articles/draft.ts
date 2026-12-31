/**
 * Proposes what to write about and drafts it. Run twice a week by `data/jobs`: at most one draft,
 * only about property in GIFT City, none when two already wait, and never published by itself.
 */
import { articleModelOn, writeArticle, type Writing } from '@/lib/ai/article-writing';
import { slugOf } from '@/lib/articles/format';
import { topicsFrom, type Topic } from '@/lib/articles/topics';
import { todayInIndia } from '@/lib/dates';
import { formatDate } from '@/lib/format';
import { isOfficial } from '@/lib/news/trust';
import * as store from '../db/articles';
import { readSetting, writeSetting } from '../db/settings';
import type { ArticleSource } from '../types';
import { figuresMaterial, readDocument, type Document, type FiguresMaterial } from './material';

/** Drafts left unread are a sign to stop, not to pile up more. */
const MOST_WAITING = 2;
const SKIPPED_KEY = 'articles:skipped';

export interface ArticleDeps {
  now: () => Date;
  /** Null when no model is set. */
  write: ((material: string, scoped: boolean) => Promise<Writing>) | null;
  read: (url: string) => Promise<Document | null>;
  figures: () => Promise<FiguresMaterial | null>;
}

export const articleDeps = (env: NodeJS.ProcessEnv = process.env): ArticleDeps => ({
  now: () => new Date(),
  write: articleModelOn(env)
    ? (material, scoped) => writeArticle(material, env, fetch, scoped)
    : null,
  read: readDocument,
  figures: figuresMaterial,
});

interface Skipped {
  key: string;
  title: string;
  reason: string;
}

export async function skippedTopics(): Promise<Skipped[]> {
  const value = await readSetting(SKIPPED_KEY);
  return Array.isArray(value) ? (value as Skipped[]) : [];
}

const skip = async (topic: Topic, reason: string) =>
  writeSetting(SKIPPED_KEY, [
    ...(await skippedTopics()).slice(-99),
    { key: topic.key, title: topic.title, reason },
  ]);

export async function proposeTopics(deps: ArticleDeps): Promise<Topic[]> {
  const [items, figures, written, skipped] = await Promise.all([
    store.officialItems(),
    deps.figures().catch(() => null),
    store.writtenAbout(),
    skippedTopics(),
  ]);
  const used = new Set([...written, ...skipped.map((s) => s.key)]);
  return topicsFrom(items, figures?.filedOn ?? null, used, todayInIndia(deps.now()));
}

export type Drafted = { id: string } | { skipped: string };

async function keep(
  material: string,
  sources: ArticleSource[],
  key: string | null,
  deps: ArticleDeps,
  scoped = false,
): Promise<Drafted> {
  if (!deps.write) throw new Error('No AI model is set: OPENROUTER_ARTICLE_MODEL is empty.');
  const answer = await deps.write(material, scoped);
  if ('skipped' in answer) return answer;
  const { title, summary, body } = answer.written;
  const id = await store.insertArticle({
    slug: slugOf(title),
    title,
    summary,
    body,
    sources,
    material,
    materialKeys: key ? [key] : [],
    aiDrafted: true,
  });
  return { id };
}

/** `scoped`: no one chose it, so the model passes over what is not about property. */
export async function draftTopic(
  topic: Topic,
  deps: ArticleDeps,
  { scoped = false } = {},
): Promise<Drafted> {
  let material: string;
  let sources: ArticleSource[];
  if (topic.kind === 'figures') {
    const figures = await deps.figures();
    if (!figures) return { skipped: 'fewer than two projects have a current return' };
    ({ material, sources } = figures);
  } else {
    const item = (await store.officialItems()).find((i) => `news:${i.id}` === topic.key);
    let document: Document | null = null;
    try {
      document = item ? await deps.read(item.url) : null;
    } catch {
      // Not remembered as passed over: the site may only be down.
      return { skipped: 'the official page could not be fetched' };
    }
    if (!item || !document) {
      await skip(topic, 'too little text to write from');
      return { skipped: 'too little text to write from' };
    }
    const dated = formatDate(item.publishedOn ?? item.readOn);
    material = `${item.title}\nFrom: ${item.publisher}\nDated: ${dated}\n\n${document.text}`;
    sources = [{ title: item.title, publisher: item.publisher, url: item.url }];
  }
  const drafted = await keep(material, sources, topic.key, deps, scoped);
  if ('skipped' in drafted) await skip(topic, drafted.skipped);
  return drafted;
}

/** A visitor's question a person typed, answered from the official pages they name. */
export async function draftQuestion(
  question: string,
  links: string[],
  deps: ArticleDeps,
): Promise<Drafted> {
  const outside = links.find((url) => !url.startsWith('https://') || !isOfficial(url));
  if (outside) return { skipped: `not an official page: ${outside}` };
  const parts: string[] = [];
  const sources: ArticleSource[] = [];
  for (const url of links) {
    const document = await deps.read(url).catch(() => null);
    if (!document) return { skipped: `could not read enough from ${url}` };
    const publisher = new URL(url).hostname.replace(/^www\./, '');
    parts.push(`From ${publisher}: ${document.title}\n${document.text}`);
    sources.push({ title: document.title || url, publisher, url });
  }
  const material = `The question to answer: ${question}\n\n${parts.join('\n\n---\n\n')}`;
  return keep(material.slice(0, 40_000), sources, null, deps);
}

export interface ArticleRun {
  ok: boolean;
  summary: string;
}

export async function runArticles(deps: ArticleDeps = articleDeps()): Promise<ArticleRun> {
  if (!deps.write) return { ok: true, summary: 'No AI model is set: nothing written.' };
  const waiting = (await store.allArticles()).filter((a) => a.status === 'draft' && a.aiDrafted);
  if (waiting.length >= MOST_WAITING) {
    return { ok: true, summary: `${waiting.length} drafts already wait: none written.` };
  }
  // A few tries: a topic with nothing in it is passed over for the next.
  try {
    const offered = (await proposeTopics(deps)).filter((topic) => topic.auto);
    for (const topic of offered.slice(0, 3)) {
      const drafted = await draftTopic(topic, deps, { scoped: true });
      if ('id' in drafted) return { ok: true, summary: `Drafted: ${topic.title}` };
    }
  } catch (cause) {
    // Not marked failed: a failed job is retried within hours, and each try is paid for.
    return {
      ok: true,
      summary: `Not written: ${cause instanceof Error ? cause.message : 'unknown'}.`,
    };
  }
  return { ok: true, summary: 'Nothing new worth writing about.' };
}
