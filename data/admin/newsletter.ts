/** The admin's Newsletter screen. Callers check the admin first. */
import { alertChannels } from '@/lib/alerts/config';
import { createNewsletterDeps } from '../newsletter';
import { nextIssue } from '../newsletter/service';
import type { NewsletterContent } from '../types';

export interface AdminIssue {
  id: string;
  number: number;
  madeAt: string;
  items: number;
  sent: number;
  finished: boolean;
}

export interface NewsletterScreen {
  /** False where email has no keys: nothing is offered or sent. */
  emailOn: boolean;
  paused: boolean;
  readers: number;
  waiting: number;
  next: { send: boolean; reason: string; content: NewsletterContent };
  issues: AdminIssue[];
}

const sizeOf = (content: NewsletterContent) =>
  Object.values(content).reduce((total, items: unknown[]) => total + items.length, 0);

export async function newsletterScreen(): Promise<NewsletterScreen> {
  const deps = createNewsletterDeps();
  const [draft, counts, paused, issues] = await Promise.all([
    nextIssue(deps),
    deps.store.counts(),
    deps.paused(),
    deps.store.issues(20),
  ]);
  return {
    emailOn: alertChannels().email,
    paused,
    readers: counts.reading,
    waiting: counts.waiting,
    next: { ...draft.verdict, content: draft.content },
    issues: issues.map((i) => ({
      id: i.id,
      number: i.seq,
      madeAt: i.createdAt.toISOString(),
      items: sizeOf(i.content),
      sent: i.sent,
      finished: !!i.finishedAt,
    })),
  };
}
