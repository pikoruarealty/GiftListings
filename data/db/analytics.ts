/**
 * Analytics events (lib/analytics). Writes come from the public route and from a lead being
 * stored; reads are for the admin, lead tiers, the person's own data file and removal.
 */
import { and, asc, count, desc, eq, gte, inArray } from 'drizzle-orm';
import type { Action, Device, EventName, Screen, VisitorRef } from '../../lib/analytics/events';
import { indiaDay } from '../../lib/analytics/format';
import { aboutProject, type StoredEvent } from '../../lib/analytics/visitors';
import type { TierBrowsing } from '../../lib/lead-tier';
import { getDb } from './client';
import * as t from './schema';

export interface NewEvent extends VisitorRef {
  name: EventName;
  screen: Screen;
  item: string | null;
  action: Action | null;
  seconds: number | null;
  source: string | null;
  device: Device;
}

export async function saveEvent(event: NewEvent, url?: string): Promise<void> {
  const { visitor, visit, ...rest } = event;
  await getDb(url)
    .db.insert(t.browsingEvents)
    .values({ ...rest, visitorId: visitor, visitId: visit });
}

const stored = (r: typeof t.browsingEvents.$inferSelect): StoredEvent => ({
  at: r.at,
  visitor: r.visitorId,
  visit: r.visitId,
  name: r.name,
  screen: r.screen,
  item: r.item,
  action: r.action,
  seconds: r.seconds,
  source: r.source,
  device: r.device,
});

/** The most rows one screen works from: the newest ones. */
export const EVENT_LIMIT = 200_000;

export async function eventsSince(since: Date, url?: string): Promise<StoredEvent[]> {
  const rows = await getDb(url)
    .db.select()
    .from(t.browsingEvents)
    .where(gte(t.browsingEvents.at, since))
    .orderBy(desc(t.browsingEvents.at))
    .limit(EVENT_LIMIT);
  return rows.map(stored);
}

export async function eventsOfVisitor(visitor: string, url?: string): Promise<StoredEvent[]> {
  const rows = await getDb(url)
    .db.select()
    .from(t.browsingEvents)
    .where(eq(t.browsingEvents.visitorId, visitor))
    .orderBy(asc(t.browsingEvents.at))
    .limit(5000);
  return rows.map(stored);
}

export interface ProjectMeta {
  name: string;
  developer: string;
  block: string;
  use: string;
}

/** What projects share, by short name, drafts and the unpublished included. */
export async function projectMeta(
  slugs: string[],
  url?: string,
): Promise<Map<string, ProjectMeta>> {
  if (!slugs.length) return new Map();
  const rows = await getDb(url)
    .db.select({
      slug: t.projects.slug,
      name: t.projects.name,
      developer: t.developers.name,
      block: t.blocks.name,
      use: t.projects.projectType,
    })
    .from(t.projects)
    .innerJoin(t.developers, eq(t.projects.developerId, t.developers.id))
    .innerJoin(t.blocks, eq(t.projects.blockId, t.blocks.id))
    .where(inArray(t.projects.slug, slugs));
  return new Map(rows.map(({ slug, ...meta }) => [slug, meta]));
}

/** Requests of a period by kind and by where they stand. No person in it. */
export async function requestCounts(since: Date, url?: string) {
  const { db } = getDb(url);
  const [enquiries, visits] = await Promise.all([
    db
      .select({
        kind: t.enquiries.kind,
        status: t.enquiries.status,
        cancelledAt: t.enquiries.cancelledAt,
        n: count(),
      })
      .from(t.enquiries)
      .where(gte(t.enquiries.createdAt, since))
      .groupBy(t.enquiries.kind, t.enquiries.status, t.enquiries.cancelledAt),
    db
      .select({ status: t.siteVisits.status, n: count() })
      .from(t.siteVisits)
      .where(gte(t.siteVisits.createdAt, since))
      .groupBy(t.siteVisits.status),
  ]);
  return [
    ...enquiries.map((r) => ({
      kind: r.kind as string,
      status: r.cancelledAt ? 'cancelled' : (r.status as string),
      n: r.n,
    })),
    ...visits.map((r) => ({ kind: 'site_visit', status: r.status as string, n: r.n })),
  ];
}

export interface SentBy {
  visitor: string;
  reference: string;
  name: string | null;
}

/** The requests sent from these browsers, to say who a visitor turned out to be. */
export async function leadsOfVisitors(visitors: string[], url?: string): Promise<SentBy[]> {
  if (!visitors.length) return [];
  const { db } = getDb(url);
  const [enquiries, visits] = await Promise.all(
    ([t.enquiries, t.siteVisits] as const).map((table) =>
      db
        .select({ visitor: table.visitorId, number: table.number, name: t.customers.name })
        .from(table)
        .innerJoin(t.customers, eq(table.customerId, t.customers.id))
        .where(and(inArray(table.visitorId, visitors))),
    ),
  );
  return [
    ...enquiries!.map((r) => ({
      visitor: r.visitor!,
      reference: `GL-${r.number}`,
      name: r.name,
    })),
    ...visits!.map((r) => ({ visitor: r.visitor!, reference: `SV-${r.number}`, name: r.name })),
  ];
}

/**
 * What each person's browsers did since `since`. `people` maps each person to the browsers their
 * requests came from.
 */
export async function browsingOf(
  people: Map<string, string[]>,
  since: Date,
  url?: string,
): Promise<Map<string, TierBrowsing>> {
  const all = [...new Set([...people.values()].flat())];
  if (!all.length) return new Map();
  const rows = (
    await getDb(url)
      .db.select()
      .from(t.browsingEvents)
      .where(and(inArray(t.browsingEvents.visitorId, all), gte(t.browsingEvents.at, since)))
  ).map(stored);
  const meta = await projectMeta(
    [...new Set(rows.flatMap((r) => (r.item && aboutProject(r) ? [r.item] : [])))],
    url,
  );

  const out = new Map<string, TierBrowsing>();
  for (const [person, browsers] of people) {
    const mine = rows.filter((r) => browsers.includes(r.visitor));
    if (!mine.length) continue;
    const projects = new Map<string, { views: number; seconds: number }>();
    for (const r of mine) {
      const name = r.item && aboutProject(r) && meta.get(r.item)?.name;
      if (!name) continue;
      const held = projects.get(name) ?? { views: 0, seconds: 0 };
      if (r.name === 'view' && r.screen === 'project') held.views += 1;
      held.seconds += r.seconds ?? 0;
      projects.set(name, held);
    }
    out.set(person, {
      days: new Set(mine.map((r) => indiaDay(r.at))).size,
      seconds: mine.reduce((sum, r) => sum + (r.seconds ?? 0), 0),
      projects: [...projects]
        .map(([name, p]) => ({ name, ...p }))
        .filter((p) => p.views || p.seconds)
        .sort((a, b) => b.seconds - a.seconds || b.views - a.views || a.name.localeCompare(b.name)),
      taps: mine.filter((r) => r.name === 'click' && aboutProject(r)).length,
      contacts: mine.filter((r) => r.name === 'call' || r.name === 'whatsapp').length,
    });
  }
  return out;
}
