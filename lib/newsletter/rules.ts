/**
 * When the newsletter goes, and what is in it. It decides for itself (user, 2027-01-02: "dont keep
 * it on admin to press send, we need to automate that evaluation whether to send or not"). Pure:
 * the job reads, this judges.
 */
import type { NewsletterContent } from '@/data/types';
import { addDays } from '@/lib/dates';
import { formatDate } from '@/lib/format';

/** An issue at most this often. */
export const EVERY_DAYS = 14;
/** Nothing older than this goes in. */
export const WINDOW_DAYS = 30;
/** Events are told of this long before they start. */
export const EVENT_AHEAD_DAYS = 45;
/** Without a new article or building, this many headlines and events make an issue. */
export const ENOUGH_HEADLINES = 3;
/** Brevo's daily limit is shared with alerts and project updates: the rest wait a day. */
export const DAILY_LIMIT = 100;

const MOST = { projects: 6, articles: 3, events: 5, news: 6, rules: 6 };
/** Sent only between these hours, India time. */
const HOURS = { from: 9, to: 19 };

type With<K extends keyof NewsletterContent> = (NewsletterContent[K][number] & { id: string })[];

/** What could go into the next issue, each list newest first (events soonest first). */
export interface Candidates {
  projects: With<'projects'>;
  articles: With<'articles'>;
  events: With<'events'>;
  news: With<'news'>;
  rules: With<'rules'>;
}

export interface Picked {
  content: NewsletterContent;
  /** Headlines, events and articles this issue uses up. */
  covered: string[];
  /** Buildings it lists, so they are not listed as new again. */
  projectIds: string[];
}

/** As the issue keeps them: our own ids are not part of it. */
const without = <T extends { id: string }>(items: T[]): Omit<T, 'id'>[] =>
  items.map((item) => {
    const copy: Omit<T, 'id'> & { id?: string } = { ...item };
    delete copy.id;
    return copy;
  });

/**
 * Takes the newest of each. A headline left over is passed over for good, so an old one never
 * turns up later; an event, article or building left over goes next time.
 */
export function pick(candidates: Candidates): Picked {
  const projects = candidates.projects.slice(0, MOST.projects);
  const articles = candidates.articles.slice(0, MOST.articles);
  const events = candidates.events.slice(0, MOST.events);
  return {
    content: {
      projects: without(projects),
      articles: without(articles),
      events: without(events),
      news: without(candidates.news.slice(0, MOST.news)),
      rules: without(candidates.rules.slice(0, MOST.rules)),
    },
    covered: [...articles, ...events, ...candidates.news, ...candidates.rules].map((i) => i.id),
    projectIds: projects.map((p) => p.id),
  };
}

export const isEnough = ({ projects, articles, events, news, rules }: NewsletterContent): boolean =>
  projects.length > 0 ||
  articles.length > 0 ||
  events.length + news.length + rules.length >= ENOUGH_HEADLINES;

export const inSendingHours = (now: Date): boolean => {
  // India is five and a half hours ahead of UTC, all year.
  const hour = new Date(now.getTime() + 330 * 60_000).getUTCHours();
  return hour >= HOURS.from && hour < HOURS.to;
};

export interface Verdict {
  send: boolean;
  /** For the admin: why it goes, or why it waits. */
  reason: string;
}

export function verdict({
  content,
  lastOn,
  today,
  readers,
  paused,
}: {
  content: NewsletterContent;
  /** The day the last issue was made up. */
  lastOn: string | null;
  today: string;
  readers: number;
  paused: boolean;
}): Verdict {
  const wait = (reason: string) => ({ send: false, reason });
  if (paused) return wait('Paused: nothing goes until sending is resumed.');
  if (!readers) return wait('No one has subscribed yet.');
  const next = lastOn ? addDays(lastOn, EVERY_DAYS) : null;
  if (next && today < next) return wait(`The next one is no earlier than ${formatDate(next)}.`);
  if (!isEnough(content)) {
    return wait(
      `Not enough is new. It needs an article, a newly listed building, or ${ENOUGH_HEADLINES} headlines or events.`,
    );
  }
  return { send: true, reason: 'Ready: it goes between 9 am and 7 pm, India time.' };
}
