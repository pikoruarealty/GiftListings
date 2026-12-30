/** The admin's figures from the browsing record. Pure, so they can be tested without a database. */
import type { Device, Screen, BrowsingEventName } from './browsing';

export interface StatsEvent {
  at: Date;
  visitor: string;
  visit: string;
  name: BrowsingEventName;
  screen: Screen | null;
  item: string | null;
  source: string | null;
  device: Device;
}

export interface Count {
  key: string;
  visits: number;
}

export interface ProjectCount {
  slug: string;
  views: number;
  visitors: number;
  forms: number;
  sent: number;
}

export interface BrowsingStats {
  visitors: number;
  visits: number;
  /** Visits reaching each step, each step within the one before. */
  funnel: { label: string; visits: number }[];
  /** Visits that asked for a code and sent nothing. */
  codeNotSent: number;
  /** The last screen of each visit that sent nothing. */
  leftOn: Count[];
  projects: ProjectCount[];
  sources: Count[];
  devices: Count[];
  taps: { call: number; whatsapp: number };
}

const PROJECT_SCREENS: (Screen | null)[] = ['project', 'gallery', 'project_units', 'file'];

const ranked = (keys: string[]): Count[] => {
  const counts = new Map<string, number>();
  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
  return [...counts]
    .map(([key, visits]) => ({ key, visits }))
    .sort((a, b) => b.visits - a.visits || a.key.localeCompare(b.key));
};

export function browsingStats(events: StatsEvent[]): BrowsingStats {
  const ordered = [...events].sort((a, b) => a.at.getTime() - b.at.getTime());
  const visits = new Map<string, StatsEvent[]>();
  for (const e of ordered) {
    const held = visits.get(e.visit);
    if (held) held.push(e);
    else visits.set(e.visit, [e]);
  }
  const all = [...visits.values()];

  // A form belongs to its project whichever screen it was opened on.
  const aboutProject = (e: StatsEvent) =>
    e.name === 'form' || e.name === 'sent' || PROJECT_SCREENS.includes(e.screen);
  const sawProject = (v: StatsEvent[]) => v.some(aboutProject);
  const openedForm = (v: StatsEvent[]) => v.some((e) => e.name === 'form' || e.name === 'sent');
  const sent = (v: StatsEvent[]) => v.some((e) => e.name === 'sent');
  const looked = all.filter(sawProject);
  const started = looked.filter(openedForm);

  const projects = new Map<string, ProjectCount & { who: Set<string> }>();
  for (const e of ordered) {
    if (!e.item || !aboutProject(e)) continue;
    let p = projects.get(e.item);
    if (!p) {
      p = { slug: e.item, views: 0, visitors: 0, forms: 0, sent: 0, who: new Set() };
      projects.set(e.item, p);
    }
    if (e.name === 'view' && e.screen === 'project') {
      p.views += 1;
      p.who.add(e.visitor);
    }
    if (e.name === 'form') p.forms += 1;
    if (e.name === 'sent') p.sent += 1;
  }

  return {
    visitors: new Set(ordered.map((e) => e.visitor)).size,
    visits: all.length,
    funnel: [
      { label: 'Visited the site', visits: all.length },
      { label: 'Looked at a project', visits: looked.length },
      { label: 'Opened a request form', visits: started.length },
      { label: 'Sent a request', visits: started.filter(sent).length },
    ],
    codeNotSent: all.filter((v) => v.some((e) => e.name === 'code') && !sent(v)).length,
    leftOn: ranked(
      all.filter((v) => !sent(v)).flatMap((v) => v.findLast((e) => e.screen)?.screen ?? []),
    ),
    projects: [...projects.values()]
      .map(({ who, ...p }) => ({ ...p, visitors: who.size }))
      .sort((a, b) => b.views - a.views || a.slug.localeCompare(b.slug)),
    // The first thing a visit says about where it came from.
    sources: ranked(all.map((v) => v.find((e) => e.source)?.source ?? 'direct or not known')),
    devices: ranked(all.map((v) => v[0]!.device)),
    taps: {
      call: ordered.filter((e) => e.name === 'call').length,
      whatsapp: ordered.filter((e) => e.name === 'whatsapp').length,
    },
  };
}
