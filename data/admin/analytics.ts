/** The Analytics screens' figures. Server only; every caller has passed `requireAdmin`. */
import 'server-only';
import { dashboardOf, demandBy, overviewOf, type Period } from '@/lib/analytics/dashboard';
import { insightsOf } from '@/lib/analytics/insights';
import { journeyOf, listVisitors, type VisitorFilter } from '@/lib/analytics/visitors';
import {
  EVENT_LIMIT,
  eventsOfVisitor,
  eventsSince,
  leadsOfVisitors,
  projectMeta,
  requestCounts,
} from '../db/analytics';

const DAY_MS = 24 * 60 * 60_000;
/** The visitors one list shows. */
const LIST = 100;

const ago = (now: Date, days: number) => new Date(now.getTime() - days * DAY_MS);

export async function analyticsFigures(days: Period) {
  const now = new Date();
  const from = ago(now, days);
  // Twice the period, so the one before can be set beside it.
  const events = await eventsSince(ago(now, days * 2));
  const current = events.filter((e) => e.at >= from);
  const data = dashboardOf(current, { from, to: now });
  const meta = await projectMeta(data.projects.map((p) => p.slug));
  const name = (slug: string) => meta.get(slug)?.name ?? slug;
  // A short name that matches no project is left out: anyone can send one.
  const projects = data.projects.flatMap((p) => {
    const found = meta.get(p.slug);
    return found ? [{ ...p, name: found.name }] : [];
  });
  return {
    ...data,
    projects,
    previous: overviewOf(events.filter((e) => e.at < from)),
    developers: demandBy(current, (slug) => meta.get(slug)?.developer ?? null),
    blocks: demandBy(current, (slug) => meta.get(slug)?.block ?? null),
    uses: demandBy(current, (slug) => meta.get(slug)?.use ?? null),
    requests: await requestCounts(from),
    insights: insightsOf({ ...data, projects }, name),
    cut: events.length >= EVENT_LIMIT,
  };
}

export type AnalyticsFigures = Awaited<ReturnType<typeof analyticsFigures>>;

export async function visitorList(days: Period, filter: VisitorFilter) {
  const rows = listVisitors(await eventsSince(ago(new Date(), days)), filter);
  const shown = rows.slice(0, LIST);
  const [meta, sent] = await Promise.all([
    projectMeta([...new Set(shown.flatMap((r) => r.viewed))]),
    leadsOfVisitors(shown.map((r) => r.id)),
  ]);
  return {
    total: rows.length,
    rows: shown.map((r) => ({
      ...r,
      viewed: r.viewed.flatMap((slug) => meta.get(slug)?.name ?? []),
      sent: sent.filter((s) => s.visitor === r.id),
    })),
  };
}

export type VisitorList = Awaited<ReturnType<typeof visitorList>>;

export async function visitorJourney(visitor: string) {
  const events = await eventsOfVisitor(visitor);
  const meta = await projectMeta([...new Set(events.flatMap((e) => e.item ?? []))]);
  const journey = journeyOf(events, visitor, (slug) => meta.get(slug)?.name ?? slug);
  if (!journey) return null;
  return { ...journey, sent: await leadsOfVisitors([visitor]) };
}

export type VisitorJourney = NonNullable<Awaited<ReturnType<typeof visitorJourney>>>;
