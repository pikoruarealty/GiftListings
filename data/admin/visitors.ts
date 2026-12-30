/** The browsing figures for the admin. Server only; every caller has passed `requireAdmin`. */
import 'server-only';
import { browsingStats } from '@/lib/browsing-stats';
import { eventsSince, projectNames, STATS_LIMIT } from '../db/browsing';

export async function visitorFigures(days: number) {
  const events = await eventsSince(new Date(Date.now() - days * 24 * 60 * 60_000));
  const stats = browsingStats(events);
  const names = await projectNames(stats.projects.map((p) => p.slug));
  return {
    ...stats,
    // A short name that matches no project is left out: anyone can send one.
    projects: stats.projects.flatMap((p) => {
      const name = names.get(p.slug);
      return name ? [{ ...p, name }] : [];
    }),
    cut: events.length >= STATS_LIMIT,
  };
}

export type VisitorFigures = Awaited<ReturnType<typeof visitorFigures>>;
