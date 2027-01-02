/** Subscribe, confirm, send and stop, on the test database (`bun run test:db`). */
import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Email } from '@/lib/email/brevo';
import { createNewsletterDeps } from '../newsletter';
import { requestSubscription, runNewsletter, type NewsletterDeps } from '../newsletter/service';
import { getDb } from './client';
import { createDbNewsletterStore } from './newsletter';
import { applyRetention } from './privacy';
import * as t from './schema';

vi.mock('server-only', () => ({}));

const sent: { to: string; email: Email }[] = [];
let refuse = '';
let clock = new Date('2027-01-05T06:00:00Z');
let listed: string[] = [];

const deps = (): NewsletterDeps => {
  const real = createNewsletterDeps();
  return {
    ...real,
    projects: async () =>
      listed.map((name) => ({
        id: name,
        name,
        slug: name,
        developer: 'Developer',
        blockNo: 15,
        zoneNo: 1,
      })),
    paused: async () => false,
    email: async (to, email) => {
      if (to === refuse) throw new Error('refused');
      sent.push({ to, email });
    },
    now: () => clock,
  };
};

const ask = async (email: string, confirm = true) => {
  await requestSubscription(deps(), {
    email,
    language: 'en',
    consentTextVersion: 'newsletter-2027-01-02',
    pageUrl: '/newsletter',
    userAgent: null,
  });
  const [row] = await getDb().db.select().from(t.subscribers).where(eq(t.subscribers.email, email));
  if (confirm) {
    await getDb()
      .db.update(t.subscribers)
      .set({ confirmedAt: clock })
      .where(eq(t.subscribers.id, row!.id));
  }
  return row!.id;
};

const issues = () => createDbNewsletterStore().issues(10);
const to = () => sent.map((m) => m.to).sort();

describe.skipIf(!process.env.DATABASE_URL)('the newsletter, end to end', () => {
  beforeAll(async () => {
    const db = getDb().db;
    await db.delete(t.newsletterIssues);
    await db.delete(t.subscribers);
    // Only what this test lists is new.
    await db.delete(t.newsItems);
    await db.delete(t.articles);
    await db.delete(t.events);
    await db.delete(t.siteSettings).where(eq(t.siteSettings.key, 'newsletter:known_projects'));
  });

  it('counts what is listed before anyone reads as old', async () => {
    listed = ['Old Tower'];
    expect((await runNewsletter(deps())).summary).toMatch(/No one has subscribed/);
    await ask('a@example.com');
    expect((await runNewsletter(deps())).summary).toMatch(/Not enough/);
    expect(await issues()).toEqual([]);
  });

  it('sends a newly listed building to those who confirmed, once', async () => {
    await ask('b@example.com', false);
    await ask('c@example.com');
    sent.length = 0;
    listed = ['New Tower', 'Old Tower'];
    refuse = 'c@example.com';
    await runNewsletter(deps());
    expect(to()).toEqual(['a@example.com']);
    expect(sent[0]!.email.text).toContain('New Tower');
    expect(sent[0]!.email.text).not.toContain('Old Tower');
    expect(sent[0]!.email.text).toContain('/newsletter/');

    // The one that failed waits for the next day, then gets the same issue.
    sent.length = 0;
    refuse = '';
    await runNewsletter(deps());
    expect(sent).toEqual([]);
    clock = new Date('2027-01-06T06:00:00Z');
    await runNewsletter(deps());
    expect(to()).toEqual(['c@example.com']);
    expect((await issues())[0]).toMatchObject({ sent: 2 });
    expect((await issues())[0]!.finishedAt).not.toBeNull();
  });

  it('waits a fortnight, then sends only what is new', async () => {
    sent.length = 0;
    listed = ['Third Tower', 'New Tower', 'Old Tower'];
    clock = new Date('2027-01-12T06:00:00Z');
    expect((await runNewsletter(deps())).summary).toMatch(/no earlier than/);
    clock = new Date('2027-01-20T06:00:00Z');
    await runNewsletter(deps());
    expect(to()).toEqual(['a@example.com', 'c@example.com']);
    expect(sent[0]!.email.text).toContain('Third Tower');
    expect(sent[0]!.email.text).not.toContain('New Tower');
  });

  it('leaves a reader as they were when their address is typed again', async () => {
    const id = await ask('a@example.com', false);
    expect((await createDbNewsletterStore().get(id))?.confirmedAt).not.toBeNull();
  });

  it('stops, and is removed when its time is up', async () => {
    const store = createDbNewsletterStore();
    const id = await ask('d@example.com');
    expect(await store.stop(id)).toBe(true);
    expect(await store.confirm(id)).toBe(false);
    expect((await store.counts()).reading).toBe(2);
    await applyRetention({ now: new Date('2030-01-01T00:00:00Z') });
    expect(await store.get(id)).toBeNull();
  });
});
