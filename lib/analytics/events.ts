/**
 * The analytics vocabulary and what an event may carry (ported from PropCompare's
 * `lib/analytics`, user 2026-12-30). Recorded only after "Accept". An event names a kind of
 * screen, an action from a fixed list and a public short name, never a page's address or typed
 * words: some addresses carry secrets (an alert's link) and searches can carry anything.
 */

export const SCREENS = [
  'home',
  'search',
  'map',
  'block',
  'listings',
  'requirements',
  'units',
  'project',
  'gallery',
  'project_units',
  'file',
  'developer',
  'calculator',
  'guide',
  'assistant',
  'events',
  'news',
  'articles',
  'certified',
  'saved',
  'my_space',
  'menu',
  'your_data',
  'legal',
  'alerts',
  'follow',
  'other',
] as const;
export type Screen = (typeof SCREENS)[number];

/** Screens about one project; their item is the project's short name. */
export const PROJECT_SCREENS: Screen[] = ['project', 'gallery', 'project_units', 'file'];

/** What a browser may report. A request that was sent is recorded by the server, not here. */
export const BROWSER_EVENTS = [
  /** A screen was opened. */
  'view',
  /** Time it was in front of the person and in use (`./meter`). */
  'time',
  /** Something was tapped. */
  'click',
  /** A request form was opened, or a one-time code asked for. */
  'form',
  'code',
  'call',
  'whatsapp',
] as const;
export type BrowserEvent = (typeof BROWSER_EVENTS)[number];
export type EventName = BrowserEvent | 'sent';

/** What was tapped, for a click; which request, for a form or a sent one. */
export const ACTIONS = [
  'save',
  'share',
  'search',
  'filters',
  'assistant',
  'section',
  'tab',
  'project',
  'gallery',
  'brochure',
  'units',
  'map',
  'developer',
  'calculator',
  'guide',
  'link',
  'button',
  'site_visit',
  'quotation',
  'virtual_tour',
  'document',
] as const;
export type Action = (typeof ACTIONS)[number];

/** Which browser and which of its visits: random ids, made only after "Accept". */
export interface VisitorRef {
  visitor: string;
  visit: string;
}

export interface AnalyticsEvent extends VisitorRef {
  name: BrowserEvent;
  screen: Screen;
  /** A project, developer, block, calculator or guide topic by its short name. */
  item: string | null;
  action: Action | null;
  /** For `time`. */
  seconds: number | null;
  /** The campaign, else the website, that brought the visitor. Only if campaign tracking is on. */
  source: string | null;
}

/** A visit ends after this long with nothing happening. */
export const VISIT_GAP_MS = 30 * 60_000;
/** The longest stretch one report of time may carry. */
export const MAX_SECONDS = 30 * 60;

const SLUG = /^[a-z0-9][a-z0-9-]{0,99}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The first part of the path, where it is the screen itself. */
const PLAIN: Record<string, Screen> = {
  '': 'home',
  search: 'search',
  blocks: 'map',
  listings: 'listings',
  requirements: 'requirements',
  units: 'units',
  calculators: 'calculator',
  guide: 'guide',
  events: 'events',
  news: 'news',
  articles: 'articles',
  certified: 'certified',
  saved: 'saved',
  'my-space': 'my_space',
  menu: 'menu',
  'your-data': 'your_data',
  legal: 'legal',
  alerts: 'alerts',
  follow: 'follow',
  developers: 'developer',
};

/** Screens whose second part names something public, kept as the item. */
const NAMED: Record<string, Screen> = {
  blocks: 'block',
  developers: 'developer',
  calculators: 'calculator',
  guide: 'guide',
  articles: 'articles',
};

/** `path` without its language prefix (i18n `usePathname`). */
export function screenOf(path: string): { screen: Screen; item: string | null } {
  const [first = '', second, third] = path.split(/[?#]/)[0]!.split('/').filter(Boolean);
  const slug = second && SLUG.test(second) ? second : null;
  if (first === 'projects' && slug) {
    const screen =
      third === 'gallery'
        ? 'gallery'
        : third === 'units'
          ? 'project_units'
          : third === 'view'
            ? 'file'
            : 'project';
    return { screen, item: slug };
  }
  if (first === 'guide' && second === 'ask') return { screen: 'assistant', item: null };
  if (NAMED[first] && slug) return { screen: NAMED[first], item: slug };
  // Only fixed names from here: whatever else is in the address is left behind.
  return { screen: PLAIN[first] ?? 'other', item: null };
}

/** What a link to this path is, for a tap on it. */
export function linkAction(path: string): Action {
  const { screen } = screenOf(path);
  const by: Partial<Record<Screen, Action>> = {
    project: 'project',
    gallery: 'gallery',
    file: 'brochure',
    project_units: 'units',
    units: 'units',
    map: 'map',
    block: 'map',
    developer: 'developer',
    calculator: 'calculator',
    guide: 'guide',
    assistant: 'assistant',
    search: 'search',
    listings: 'search',
  };
  return by[screen] ?? 'link';
}

/** A tag from a campaign link or a website's name, cut down to something that cannot be a sentence. */
export function cleanSource(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const cleaned = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  // A long run of digits could be a phone number put into a link.
  return cleaned && !/\d{8}/.test(cleaned) ? cleaned : null;
}

/** Null for anything that is not a visitor's pair of random ids. */
export function readVisitorRef(value: unknown): VisitorRef | null {
  const v = value as Partial<VisitorRef> | null | undefined;
  if (typeof v?.visitor !== 'string' || typeof v.visit !== 'string') return null;
  if (!UUID.test(v.visitor) || !UUID.test(v.visit)) return null;
  return { visitor: v.visitor.toLowerCase(), visit: v.visit.toLowerCase() };
}

/** A request body as an event we may keep, or null. Nothing is ever an error to the sender. */
export function readEvent(body: unknown): AnalyticsEvent | null {
  const ref = readVisitorRef(body);
  if (!ref) return null;
  const { name, screen, item, action, seconds, source } = body as Record<string, unknown>;
  if (!BROWSER_EVENTS.includes(name as BrowserEvent)) return null;
  if (!SCREENS.includes(screen as Screen)) return null;
  const whole = typeof seconds === 'number' && Number.isFinite(seconds) ? Math.round(seconds) : 0;
  if (name === 'time' && whole < 1) return null;
  return {
    ...ref,
    name: name as BrowserEvent,
    screen: screen as Screen,
    item: typeof item === 'string' && SLUG.test(item) ? item : null,
    action: ACTIONS.includes(action as Action) ? (action as Action) : null,
    seconds: name === 'time' ? Math.min(whole, MAX_SECONDS) : null,
    source: cleanSource(source),
  };
}

const CRAWLER =
  /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|whatsapp|telegram|curl|wget|python-requests|node-fetch|axios/i;

/** Crawlers, link previews and scripts are not visitors. */
export const isAutomated = (userAgent: string | null): boolean =>
  !userAgent || CRAWLER.test(userAgent);

export type Device = 'phone' | 'computer';

export const deviceOf = (userAgent: string | null): Device =>
  /Mobi|iPhone|iPod|Android/i.test(userAgent ?? '') ? 'phone' : 'computer';
