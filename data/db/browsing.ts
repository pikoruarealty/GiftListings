/**
 * The browsing record (lib/browsing). Writes come from the public route and from a lead being
 * stored; reads are for the admin, the person's own data file and removal.
 */
import { and, desc, gte, inArray } from 'drizzle-orm';
import type { BrowsingEventName, Device, Screen, VisitorRef } from '../../lib/browsing';
import type { StatsEvent } from '../../lib/browsing-stats';
import type { TierBrowsing } from '../../lib/lead-tier';
import { getDb } from './client';
import * as t from './schema';

export interface NewBrowsingEvent extends VisitorRef {
  name: BrowsingEventName;
  screen: Screen;
  item: string | null;
  source: string | null;
  device: Device;
}

export async function saveBrowsingEvent(event: NewBrowsingEvent, url?: string): Promise<void> {
  const { visitor, visit, ...rest } = event;
  await getDb(url)
    .db.insert(t.browsingEvents)
    .values({ ...rest, visitorId: visitor, visitId: visit });
}

/** The most rows one admin screen works from: the newest ones. */
export const STATS_LIMIT = 100_000;

export async function eventsSince(since: Date, url?: string): Promise<StatsEvent[]> {
  const rows = await getDb(url)
    .db.select()
    .from(t.browsingEvents)
    .where(gte(t.browsingEvents.at, since))
    .orderBy(desc(t.browsingEvents.at))
    .limit(STATS_LIMIT);
  return rows.map((r) => ({
    at: r.at,
    visitor: r.visitorId,
    visit: r.visitId,
    name: r.name,
    screen: r.screen,
    item: r.item,
    source: r.source,
    device: r.device,
  }));
}

/** Project names by their short name, drafts and the unpublished included. */
export async function projectNames(slugs: string[], url?: string): Promise<Map<string, string>> {
  if (!slugs.length) return new Map();
  const rows = await getDb(url)
    .db.select({ slug: t.projects.slug, name: t.projects.name })
    .from(t.projects)
    .where(inArray(t.projects.slug, slugs));
  return new Map(rows.map((r) => [r.slug, r.name]));
}

const IST_MS = (5 * 60 + 30) * 60_000;

/**
 * What each browser did since `since`, summed for the people it sent requests for. `people`
 * maps each person to the browsers their requests came from.
 */
export async function browsingOf(
  people: Map<string, string[]>,
  since: Date,
  url?: string,
): Promise<Map<string, TierBrowsing>> {
  const all = [...new Set([...people.values()].flat())];
  if (!all.length) return new Map();
  const rows = await getDb(url)
    .db.select()
    .from(t.browsingEvents)
    .where(and(inArray(t.browsingEvents.visitorId, all), gte(t.browsingEvents.at, since)));
  const names = await projectNames(
    [...new Set(rows.flatMap((r) => (r.screen === 'project' && r.item ? [r.item] : [])))],
    url,
  );

  const out = new Map<string, TierBrowsing>();
  for (const [person, browsers] of people) {
    const mine = rows.filter((r) => browsers.includes(r.visitorId));
    if (!mine.length) continue;
    const views = new Map<string, number>();
    for (const r of mine) {
      const name = r.name === 'view' && r.screen === 'project' && r.item && names.get(r.item);
      if (name) views.set(name, (views.get(name) ?? 0) + 1);
    }
    out.set(person, {
      days: new Set(mine.map((r) => new Date(r.at.getTime() + IST_MS).toISOString().slice(0, 10)))
        .size,
      projects: [...views]
        .map(([name, n]) => ({ name, views: n }))
        .sort((a, b) => b.views - a.views || a.name.localeCompare(b.name)),
      taps: mine.filter((r) => r.name === 'call' || r.name === 'whatsapp').length,
    });
  }
  return out;
}
