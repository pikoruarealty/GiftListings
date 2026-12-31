/**
 * The visitors behind the figures, and what one of them did (ported from PropCompare). A visitor
 * is one browser, told apart by a random id. Pure.
 */
import { PROJECT_SCREENS, type Action, type Device, type EventName, type Screen } from './events';
import { duration, indiaDay } from './format';

export interface StoredEvent {
  at: Date;
  visitor: string;
  visit: string;
  name: EventName;
  screen: Screen;
  item: string | null;
  action: Action | null;
  seconds: number | null;
  source: string | null;
  device: Device;
}

export const SCREEN_LABEL: Record<Screen, string> = {
  home: 'Home',
  search: 'Search',
  map: 'Map',
  block: 'A block',
  listings: 'Search results',
  requirements: 'Office requirements',
  units: 'Unit search',
  project: 'A project page',
  gallery: 'Project photos',
  project_units: 'Project units',
  file: 'Brochure or price sheet',
  developer: 'Developers',
  calculator: 'Calculators',
  guide: 'Guide',
  assistant: 'Assistant',
  events: 'Events',
  news: 'News',
  articles: 'Articles',
  certified: 'GCD Certified',
  saved: 'Saved',
  my_space: 'My space',
  menu: 'Menu',
  your_data: 'Your data',
  legal: 'Legal pages',
  alerts: 'An alert',
  follow: 'Project updates',
  other: 'Another page',
};

export const ACTION_LABEL: Record<Action, string> = {
  save: 'Save',
  share: 'Share',
  search: 'Search',
  filters: 'Filters',
  assistant: 'Assistant',
  section: 'A section of a page',
  tab: 'A tab',
  project: 'A project',
  gallery: 'Photos',
  brochure: 'Brochure or price sheet',
  units: 'Units',
  map: 'Map',
  developer: 'A developer',
  calculator: 'A calculator',
  guide: 'A guide topic',
  link: 'Another link',
  button: 'Another button',
  site_visit: 'Book visit',
  quotation: 'Request quotation',
  virtual_tour: 'Virtual tour',
  document: 'Open a file',
};

/** The funnel, each step within the one before. */
export const STEPS = [
  { key: 'visited', label: 'Visited' },
  { key: 'viewed', label: 'Looked at a project' },
  { key: 'engaged', label: 'Did something with it' },
  { key: 'form', label: 'Opened a request form' },
  { key: 'sent', label: 'Sent a request' },
] as const;
export type StepKey = (typeof STEPS)[number]['key'];

const DOING: (Action | null)[] = [
  'save',
  'share',
  'gallery',
  'brochure',
  'units',
  'map',
  'section',
  'tab',
  'calculator',
];

export const aboutProject = (e: StoredEvent): boolean =>
  e.name === 'form' || e.name === 'sent' || PROJECT_SCREENS.includes(e.screen);

/** How far down the funnel these events reach: an index into `STEPS`. */
export function stepOf(events: StoredEvent[]): number {
  if (!events.some(aboutProject)) return 0;
  const sent = events.some((e) => e.name === 'sent');
  const form = sent || events.some((e) => e.name === 'form');
  const did =
    form ||
    events.some(
      (e) =>
        e.name === 'call' ||
        e.name === 'whatsapp' ||
        (e.name === 'click' && PROJECT_SCREENS.includes(e.screen) && DOING.includes(e.action)),
    );
  return sent ? 4 : form ? 3 : did ? 2 : 1;
}

export interface Visit {
  id: string;
  visitor: string;
  events: StoredEvent[];
  seconds: number;
  source: string;
  device: Device;
}

/** A visit with nothing but time in it is the tail of an earlier one: it is not counted. */
export function visitsOf(events: StoredEvent[]): Visit[] {
  const byVisit = new Map<string, StoredEvent[]>();
  for (const e of [...events].sort((a, b) => a.at.getTime() - b.at.getTime())) {
    const held = byVisit.get(e.visit);
    if (held) held.push(e);
    else byVisit.set(e.visit, [e]);
  }
  return [...byVisit].flatMap(([id, all]) =>
    all.some((e) => e.name !== 'time')
      ? [
          {
            id,
            visitor: all[0]!.visitor,
            events: all,
            seconds: all.reduce((sum, e) => sum + (e.seconds ?? 0), 0),
            source: all.find((e) => e.source)?.source ?? 'direct or not known',
            device: all[0]!.device,
          },
        ]
      : [],
  );
}

export function byVisitor(visits: Visit[]): Map<string, Visit[]> {
  const out = new Map<string, Visit[]>();
  for (const v of visits) {
    const held = out.get(v.visitor);
    if (held) held.push(v);
    else out.set(v.visitor, [v]);
  }
  return out;
}

export interface VisitorRow {
  id: string;
  label: string;
  firstSeen: Date;
  lastSeen: Date;
  visits: number;
  days: number;
  taps: number;
  seconds: number;
  device: Device;
  source: string;
  /** Projects looked at, by short name, most viewed first. */
  viewed: string[];
  step: number;
}

/** A visitor's label: the first six characters of its id. */
export const visitorLabel = (id: string): string =>
  `Visitor ${id.replace(/-/g, '').slice(0, 6).toUpperCase()}`;

export interface VisitorFilter {
  /** Got at least this far. */
  reached?: StepKey;
  /** Got this far and no further. */
  stopped?: StepKey;
  project?: string;
  source?: string;
  device?: string;
}

/** A filter from the address's query; anything that does not fit is left out. */
export function readFilter(query: Record<string, string | string[] | undefined>): VisitorFilter {
  const one = (key: string) => {
    const value = query[key];
    const text = Array.isArray(value) ? value[0] : value;
    return text && text.length <= 100 ? text : undefined;
  };
  const step = (key: string) => STEPS.find((s) => s.key === one(key))?.key;
  return {
    reached: step('reached'),
    stopped: step('stopped'),
    project: one('project'),
    source: one('source'),
    device: one('device'),
  };
}

export function listVisitors(events: StoredEvent[], filter: VisitorFilter = {}): VisitorRow[] {
  const rows: VisitorRow[] = [];
  const index = (key: StepKey) => STEPS.findIndex((s) => s.key === key);
  for (const [id, visits] of byVisitor(visitsOf(events))) {
    const all = visits.flatMap((v) => v.events);
    const views = new Map<string, number>();
    for (const e of all) {
      if (e.name === 'view' && e.screen === 'project' && e.item) {
        views.set(e.item, (views.get(e.item) ?? 0) + 1);
      }
    }
    const row: VisitorRow = {
      id,
      label: visitorLabel(id),
      firstSeen: all[0]!.at,
      lastSeen: all[all.length - 1]!.at,
      visits: visits.length,
      days: new Set(all.map((e) => indiaDay(e.at))).size,
      taps: all.filter((e) => ['click', 'call', 'whatsapp'].includes(e.name)).length,
      seconds: visits.reduce((sum, v) => sum + v.seconds, 0),
      device: all[all.length - 1]!.device,
      source: visits.find((v) => v.source !== 'direct or not known')?.source ?? visits[0]!.source,
      viewed: [...views].sort((a, b) => b[1] - a[1]).map(([slug]) => slug),
      step: stepOf(all),
    };
    if (filter.reached && row.step < index(filter.reached)) continue;
    if (filter.stopped && row.step !== index(filter.stopped)) continue;
    if (filter.project && !all.some((e) => aboutProject(e) && e.item === filter.project)) continue;
    if (filter.source && !visits.some((v) => v.source === filter.source)) continue;
    if (filter.device && !visits.some((v) => v.device === filter.device)) continue;
    rows.push(row);
  }
  return rows.sort((a, b) => b.lastSeen.getTime() - a.lastSeen.getTime());
}

/** One event in plain words. `name` turns a short name into the project's name. */
export function describeEvent(e: StoredEvent, name: (slug: string) => string): string {
  const about = e.item ? (PROJECT_SCREENS.includes(e.screen) ? name(e.item) : e.item) : null;
  const screen = SCREEN_LABEL[e.screen];
  const where = PROJECT_SCREENS.includes(e.screen)
    ? e.screen === 'project'
      ? (about ?? screen)
      : `${screen}${about ? ` of ${about}` : ''}`
    : about
      ? `${screen}: ${about}`
      : screen;
  const project = e.item ? name(e.item) : 'a project';
  const action = e.action ? ACTION_LABEL[e.action] : null;
  switch (e.name) {
    case 'view':
      return `Opened ${where}`;
    case 'time':
      return `Spent ${duration(e.seconds)} on ${where}`;
    case 'click':
      return `Tapped “${action ?? 'something'}” on ${where}`;
    case 'form':
      return `Opened the form “${action ?? 'request'}” for ${project}`;
    case 'code':
      return 'Asked for a one-time code';
    case 'sent':
      return `Sent a request (${action ?? 'request'}) for ${project}`;
    case 'call':
      return `Tapped Call on ${where}`;
    case 'whatsapp':
      return `Tapped WhatsApp on ${where}`;
  }
}

export interface JourneyVisit {
  id: string;
  startedAt: Date;
  seconds: number;
  events: { at: Date; text: string }[];
}

/** One visitor's events in order, visit by visit; null if there are none. */
export function journeyOf(
  events: StoredEvent[],
  visitor: string,
  name: (slug: string) => string,
): { row: VisitorRow; visits: JourneyVisit[] } | null {
  const mine = events.filter((e) => e.visitor === visitor);
  const [row] = listVisitors(mine);
  if (!row) return null;
  return {
    row,
    visits: visitsOf(mine).map((v) => ({
      id: v.id,
      startedAt: v.events[0]!.at,
      seconds: v.seconds,
      events: v.events.map((e) => ({ at: e.at, text: describeEvent(e, name) })),
    })),
  };
}
