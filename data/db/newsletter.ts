/**
 * Who reads the newsletter, what each issue held and who has had it. An address is personal data:
 * nothing here logs it, and callers check who is asking.
 */
import { and, asc, count, desc, eq, gte, isNotNull, isNull, lt, lte, or, sql } from 'drizzle-orm';
import type { NewsletterContent } from '../types';
import type { Candidates } from '@/lib/newsletter/rules';
import { getDb } from './client';
import { omit } from './live';
import * as t from './schema';

/** An address that will not take an issue is left after this many days of trying. */
export const MOST_TRIES = 3;
/** Issues looked back over for what has gone already: well past what is still new enough. */
const LOOK_BACK = 8;

export interface Subscription {
  email: string;
  language: string;
  consentTextVersion: string;
  pageUrl: string;
  userAgent: string | null;
}

export type Subscriber = typeof t.subscribers.$inferSelect;
export type Issue = typeof t.newsletterIssues.$inferSelect;

const s = t.subscribers;
const n = t.newsItems;
const reading = () => and(isNotNull(s.confirmedAt), isNull(s.stoppedAt));

export function createDbNewsletterStore(url?: string) {
  const db = () => getDb(url).db;

  /** Readers an issue is still to reach: confirmed before it was made up, and not had it. */
  const owed = (issue: Issue) =>
    db()
      .select({
        id: s.id,
        email: s.email,
        language: s.language,
        triedAt: t.newsletterSends.triedAt,
      })
      .from(s)
      .leftJoin(
        t.newsletterSends,
        and(eq(t.newsletterSends.subscriberId, s.id), eq(t.newsletterSends.issueId, issue.id)),
      )
      .where(
        and(
          reading(),
          lte(s.confirmedAt, issue.createdAt),
          isNull(t.newsletterSends.sentAt),
          or(isNull(t.newsletterSends.tries), lt(t.newsletterSends.tries, MOST_TRIES)),
        ),
      )
      .orderBy(asc(s.createdAt));

  return {
    async get(id: string): Promise<Subscriber | null> {
      const [row] = await db().select().from(s).where(eq(s.id, id));
      return row ?? null;
    },

    /**
     * Keeps what was asked for, waiting for the link. One already reading is left as it is:
     * nobody else's typing of an address changes what its owner gets.
     */
    async request(asked: Subscription, now = new Date()): Promise<string> {
      const values = { ...asked, consentedAt: now, confirmedAt: null, stoppedAt: null };
      await db()
        .insert(s)
        .values(values)
        .onConflictDoUpdate({
          target: s.email,
          set: values,
          setWhere: sql`${s.confirmedAt} is null or ${s.stoppedAt} is not null`,
        });
      const [row] = await db().select({ id: s.id }).from(s).where(eq(s.email, asked.email));
      return row!.id;
    },

    async confirm(id: string): Promise<boolean> {
      const rows = await db()
        .update(s)
        .set({ confirmedAt: new Date() })
        .where(and(eq(s.id, id), isNull(s.stoppedAt), isNull(s.confirmedAt)))
        .returning({ id: s.id });
      return rows.length > 0;
    },

    async stop(id: string): Promise<boolean> {
      const rows = await db()
        .update(s)
        .set({ stoppedAt: new Date() })
        .where(and(eq(s.id, id), isNull(s.stoppedAt)))
        .returning({ id: s.id });
      return rows.length > 0;
    },

    async counts(): Promise<{ reading: number; waiting: number }> {
      const [[on], [not]] = await Promise.all([
        db().select({ n: count() }).from(s).where(reading()),
        db()
          .select({ n: count() })
          .from(s)
          .where(and(isNull(s.confirmedAt), isNull(s.stoppedAt))),
      ]);
      return { reading: on!.n, waiting: not!.n };
    },

    async lastIssue(): Promise<Issue | null> {
      const [row] = await db()
        .select()
        .from(t.newsletterIssues)
        .orderBy(desc(t.newsletterIssues.seq))
        .limit(1);
      return row ?? null;
    },

    async createIssue(content: NewsletterContent, covered: string[], now: Date): Promise<Issue> {
      const [row] = await db()
        .insert(t.newsletterIssues)
        .values({ content, covered, createdAt: now })
        .returning();
      return row!;
    },

    async finishIssue(id: string, now: Date): Promise<void> {
      await db()
        .update(t.newsletterIssues)
        .set({ finishedAt: now })
        .where(eq(t.newsletterIssues.id, id));
    },

    async issues(limit: number) {
      return db()
        .select({
          id: t.newsletterIssues.id,
          seq: t.newsletterIssues.seq,
          content: t.newsletterIssues.content,
          createdAt: t.newsletterIssues.createdAt,
          finishedAt: t.newsletterIssues.finishedAt,
          sent: count(t.newsletterSends.sentAt),
        })
        .from(t.newsletterIssues)
        .leftJoin(t.newsletterSends, eq(t.newsletterSends.issueId, t.newsletterIssues.id))
        .groupBy(t.newsletterIssues.id)
        .orderBy(desc(t.newsletterIssues.seq))
        .limit(limit);
    },

    /** Readers to try now: not tried today already. */
    async due(issue: Issue, today: Date, limit: number) {
      const rows = await owed(issue);
      return rows.filter((r) => !r.triedAt || r.triedAt < today).slice(0, limit);
    },

    /** Readers it is still owed, today's failures too. */
    async stillOwed(issue: Issue): Promise<number> {
      return (await owed(issue)).length;
    },

    async triedSince(since: Date): Promise<number> {
      const [row] = await db()
        .select({ n: count() })
        .from(t.newsletterSends)
        .where(gte(t.newsletterSends.triedAt, since));
      return row!.n;
    },

    async record(issueId: string, subscriberId: string, sent: boolean, now: Date): Promise<void> {
      const values = { triedAt: now, sentAt: sent ? now : null };
      await db()
        .insert(t.newsletterSends)
        .values({ issueId, subscriberId, ...values })
        .onConflictDoUpdate({
          target: [t.newsletterSends.issueId, t.newsletterSends.subscriberId],
          set: { ...values, tries: sql`${t.newsletterSends.tries} + 1` },
        });
    },

    /** What is new enough for an issue and in none before it. Buildings are read elsewhere. */
    async candidates(since: string, today: string, ahead: string) {
      const past = await db()
        .select({ covered: t.newsletterIssues.covered })
        .from(t.newsletterIssues)
        .orderBy(desc(t.newsletterIssues.seq))
        .limit(LOOK_BACK);
      const gone = new Set(past.flatMap((i) => i.covered));
      const dated = sql<string>`coalesce(${n.publishedOn}, ${n.readOn})::text`;
      const [stories, events, articles] = await Promise.all([
        db()
          .select({
            id: n.id,
            part: n.part,
            title: n.title,
            publisher: n.publisher,
            url: n.url,
            date: dated,
          })
          .from(n)
          .where(and(eq(n.status, 'published'), sql`${dated} >= ${since}`))
          .orderBy(desc(dated), desc(n.seq)),
        db()
          .select()
          .from(t.events)
          .where(
            and(
              eq(t.events.publishStatus, 'published'),
              gte(t.events.endsOn, today),
              lte(t.events.startsOn, ahead),
            ),
          )
          .orderBy(asc(t.events.startsOn)),
        db()
          .select()
          .from(t.articles)
          .where(and(eq(t.articles.status, 'published'), gte(t.articles.publishedOn, since)))
          .orderBy(desc(t.articles.publishedOn), desc(t.articles.seq)),
      ]);
      const fresh = <T extends { id: string }>(items: T[]) => items.filter((i) => !gone.has(i.id));
      // A headline that only announced an event listed here would say it twice.
      const announced = new Set(events.map((e) => e.newsId));
      const of = (part: string) =>
        fresh(stories.filter((i) => i.part === part && !announced.has(i.id))).map((story) =>
          omit(story, 'part'),
        );
      return {
        news: of('news'),
        rules: of('rules'),
        events: fresh(events).map(({ id, title, startsOn, endsOn, venue, url }) => ({
          id,
          title,
          startsOn,
          endsOn,
          venue,
          url,
        })),
        articles: fresh(articles).map(({ id, title, summary, slug }) => ({
          id,
          title,
          summary,
          slug,
        })),
      } satisfies Omit<Candidates, 'projects'>;
    },
  };
}

export type NewsletterStore = ReturnType<typeof createDbNewsletterStore>;
