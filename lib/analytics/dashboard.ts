/**
 * Everything the admin Analytics screen shows, worked out from the events of a period (ported
 * from PropCompare). Pure, so it can be tested without a database. Times are medians of time the
 * page was in front and in use.
 */
import type { Action, Screen } from './events';
import { indiaDay, inIndia, median } from './format';
import {
  aboutProject,
  byVisitor,
  stepOf,
  STEPS,
  visitsOf,
  type StepKey,
  type StoredEvent,
  type Visit,
} from './visitors';

export const PERIODS = [7, 30, 90, 365] as const;
export type Period = (typeof PERIODS)[number];

export interface Overview {
  visitors: number;
  visits: number;
  /** Visitors seen on two or more days. */
  returning: number;
  projectViews: number;
  sent: number;
  calls: number;
  whatsapps: number;
  medianVisitSeconds: number | null;
  /** Median time on one project within one visit. */
  medianProjectSeconds: number | null;
}

export interface GroupRow {
  key: string;
  visitors: number;
  sent: number;
}

export interface ProjectRow {
  slug: string;
  views: number;
  visitors: number;
  medianSeconds: number | null;
  saves: number;
  photos: number;
  brochures: number;
  forms: number;
  sent: number;
}

export interface Dashboard {
  overview: Overview;
  days: { day: string; visitors: number; visits: number; sent: number }[];
  /** Visits active in each hour of the day, India time. */
  hours: number[];
  /** [weekday, Monday first][hour]. */
  week: number[][];
  funnel: { key: StepKey; label: string; visitors: number; stopped: number }[];
  codeNotSent: number;
  /** The last screen of each visit that sent nothing. */
  leftOn: { key: Screen; visits: number }[];
  taps: { action: Action; taps: number; visitors: number }[];
  projects: ProjectRow[];
  sources: GroupRow[];
  devices: GroupRow[];
}

const DAY_MS = 24 * 60 * 60_000;

const sentBy = (events: StoredEvent[]) => events.filter((e) => e.name === 'sent').length;

/** Time on each project within each visit. */
function projectTimes(visits: Visit[]): Map<string, number[]> {
  const out = new Map<string, number[]>();
  for (const v of visits) {
    const mine = new Map<string, number>();
    for (const e of v.events) {
      if (e.name === 'time' && e.item && aboutProject(e)) {
        mine.set(e.item, (mine.get(e.item) ?? 0) + e.seconds!);
      }
    }
    for (const [slug, seconds] of mine) {
      const held = out.get(slug);
      if (held) held.push(seconds);
      else out.set(slug, [seconds]);
    }
  }
  return out;
}

export function overviewOf(events: StoredEvent[]): Overview {
  const visits = visitsOf(events);
  const all = visits.flatMap((v) => v.events);
  const people = byVisitor(visits);
  return {
    visitors: people.size,
    visits: visits.length,
    returning: [...people.values()].filter(
      (mine) => new Set(mine.map((v) => indiaDay(v.events[0]!.at))).size > 1,
    ).length,
    projectViews: all.filter((e) => e.name === 'view' && e.screen === 'project').length,
    sent: sentBy(all),
    calls: all.filter((e) => e.name === 'call').length,
    whatsapps: all.filter((e) => e.name === 'whatsapp').length,
    medianVisitSeconds: median(visits.map((v) => v.seconds).filter((s) => s > 0)),
    medianProjectSeconds: median([...projectTimes(visits).values()].flat()),
  };
}

/** Visitors and requests under each key a visitor has. */
function grouped(visits: Visit[], keyOf: (v: Visit) => string): GroupRow[] {
  const out = new Map<string, { people: Set<string>; sent: number }>();
  for (const v of visits) {
    const key = keyOf(v);
    const held = out.get(key) ?? { people: new Set<string>(), sent: 0 };
    held.people.add(v.visitor);
    held.sent += sentBy(v.events);
    out.set(key, held);
  }
  return [...out]
    .map(([key, g]) => ({ key, visitors: g.people.size, sent: g.sent }))
    .sort((a, b) => b.visitors - a.visitors || a.key.localeCompare(b.key));
}

function projectRows(visits: Visit[]): ProjectRow[] {
  const rows = new Map<string, ProjectRow & { who: Set<string> }>();
  for (const e of visits.flatMap((v) => v.events)) {
    if (!e.item || !aboutProject(e)) continue;
    let row = rows.get(e.item);
    if (!row) {
      row = {
        slug: e.item,
        views: 0,
        visitors: 0,
        medianSeconds: null,
        saves: 0,
        photos: 0,
        brochures: 0,
        forms: 0,
        sent: 0,
        who: new Set(),
      };
      rows.set(e.item, row);
    }
    row.who.add(e.visitor);
    if (e.name === 'view') {
      if (e.screen === 'project') row.views += 1;
      if (e.screen === 'gallery') row.photos += 1;
      if (e.screen === 'file') row.brochures += 1;
    }
    if (e.name === 'click' && e.action === 'save') row.saves += 1;
    if (e.name === 'form') row.forms += 1;
    if (e.name === 'sent') row.sent += 1;
  }
  const times = projectTimes(visits);
  return [...rows.values()]
    .map(({ who, ...row }) => ({
      ...row,
      visitors: who.size,
      medianSeconds: median(times.get(row.slug) ?? []),
    }))
    .sort((a, b) => b.views - a.views || a.slug.localeCompare(b.slug));
}

export function dashboardOf(events: StoredEvent[], range: { from: Date; to: Date }): Dashboard {
  const visits = visitsOf(events);
  const all = visits.flatMap((v) => v.events);
  const people = [...byVisitor(visits).values()].map((mine) => mine.flatMap((v) => v.events));

  const days = new Map<string, { people: Set<string>; visits: number; sent: number }>();
  const last = indiaDay(new Date(range.to.getTime() - 1));
  // Every day of the period, so a quiet day is a short bar and not a missing one.
  for (let at = range.from.getTime(); ; at += DAY_MS) {
    const day = indiaDay(new Date(Math.min(at, range.to.getTime() - 1)));
    days.set(day, { people: new Set(), visits: 0, sent: 0 });
    if (day >= last) break;
  }
  const week = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
  for (const v of visits) {
    const day = days.get(indiaDay(v.events[0]!.at));
    if (day) {
      day.people.add(v.visitor);
      day.visits += 1;
      day.sent += sentBy(v.events);
    }
    // A visit counts once in each hour it was active in.
    const hours = new Set(
      v.events.map((e) => {
        const india = inIndia(e.at);
        return `${(india.getUTCDay() + 6) % 7} ${india.getUTCHours()}`;
      }),
    );
    for (const slot of hours) {
      const [d, h] = slot.split(' ').map(Number);
      week[d!]![h!]! += 1;
    }
  }

  const reached = people.map(stepOf);
  const left = new Map<Screen, number>();
  for (const v of visits) {
    if (sentBy(v.events)) continue;
    const screen = v.events.findLast((e) => e.name !== 'time')!.screen;
    left.set(screen, (left.get(screen) ?? 0) + 1);
  }
  const taps = new Map<Action, { taps: number; who: Set<string> }>();
  for (const e of all) {
    if (e.name !== 'click' || !e.action) continue;
    const held = taps.get(e.action) ?? { taps: 0, who: new Set<string>() };
    held.taps += 1;
    held.who.add(e.visitor);
    taps.set(e.action, held);
  }

  return {
    overview: overviewOf(events),
    days: [...days].map(([day, d]) => ({
      day,
      visitors: d.people.size,
      visits: d.visits,
      sent: d.sent,
    })),
    hours: Array.from({ length: 24 }, (_, h) => week.reduce((sum, day) => sum + day[h]!, 0)),
    week,
    funnel: STEPS.map((step, i) => ({
      ...step,
      visitors: reached.filter((r) => r >= i).length,
      stopped: i < STEPS.length - 1 ? reached.filter((r) => r === i).length : 0,
    })),
    codeNotSent: visits.filter((v) => v.events.some((e) => e.name === 'code') && !sentBy(v.events))
      .length,
    leftOn: [...left]
      .map(([key, n]) => ({ key, visits: n }))
      .sort((a, b) => b.visits - a.visits || a.key.localeCompare(b.key)),
    taps: [...taps]
      .map(([action, t]) => ({ action, taps: t.taps, visitors: t.who.size }))
      .sort((a, b) => b.taps - a.taps || a.action.localeCompare(b.action)),
    projects: projectRows(visits),
    sources: grouped(visits, (v) => v.source),
    devices: grouped(visits, (v) => v.device),
  };
}

/** Projects put together by something they share (developer, block), for demand. */
export function demandBy(
  events: StoredEvent[],
  groupOf: (slug: string) => string | null,
): (GroupRow & { projects: number })[] {
  const out = new Map<string, { people: Set<string>; slugs: Set<string>; sent: number }>();
  for (const e of events) {
    if (!e.item || !aboutProject(e) || e.name === 'time') continue;
    const key = groupOf(e.item);
    if (!key) continue;
    const held = out.get(key) ?? { people: new Set(), slugs: new Set(), sent: 0 };
    held.people.add(e.visitor);
    held.slugs.add(e.item);
    if (e.name === 'sent') held.sent += 1;
    out.set(key, held);
  }
  return [...out]
    .map(([key, g]) => ({ key, visitors: g.people.size, sent: g.sent, projects: g.slugs.size }))
    .sort((a, b) => b.visitors - a.visitors || a.key.localeCompare(b.key));
}

/** How a figure moved from the period before, as words; null when there is nothing to say. */
export function change(now: number, before: number): string | null {
  if (before === 0) return now > 0 ? 'new this period' : null;
  const delta = Math.round(((now - before) / before) * 100);
  if (delta === 0) return 'level with the period before';
  return `${delta > 0 ? 'up' : 'down'} ${Math.abs(delta)}% on the period before`;
}
