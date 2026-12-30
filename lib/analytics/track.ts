/**
 * Sending analytics from the browser. Nothing is kept or sent unless the visitor accepted it on
 * the cookie banner; turning it off removes the browser's random id.
 */
import { captureAttribution } from '../attribution';
import { readChoice, subscribeChoice } from '../privacy-choice';
import {
  screenOf,
  VISIT_GAP_MS,
  type Action,
  type BrowserEvent,
  type Screen,
  type VisitorRef,
} from './events';
import { createMeter } from './meter';

const KEY = 'giftcitydekho_visitor_v1';

interface Held extends VisitorRef {
  /** When something last happened, to tell one visit from the next. */
  at: number;
}

export function nextVisit(held: Held | null, now: number, id: () => string): Held {
  if (!held) return { visitor: id(), visit: id(), at: now };
  const visit = now - held.at > VISIT_GAP_MS ? id() : held.visit;
  return { visitor: held.visitor, visit, at: now };
}

/** Browser only. This browser's ids, or null when the record was not accepted. */
export function visitorRef(): VisitorRef | null {
  try {
    if (readChoice()?.analytics !== true) {
      window.localStorage.removeItem(KEY);
      return null;
    }
    const held = JSON.parse(window.localStorage.getItem(KEY) ?? 'null') as Held | null;
    const next = nextVisit(held, Date.now(), () => crypto.randomUUID());
    window.localStorage.setItem(KEY, JSON.stringify(next));
    return { visitor: next.visitor, visit: next.visit };
  } catch {
    // Storage blocked: with nothing to tell visits apart, nothing is recorded.
    return null;
  }
}

/** The path as the site's screens know it: no language in front. */
export const sitePath = (path = window.location.pathname) =>
  path.replace(/^\/(hi|gu)(?=\/|$)/, '') || '/';

function sourceNow(): string | null {
  const { utmSource, utmMedium, utmCampaign, referrer } = captureAttribution();
  const tags = [utmSource, utmMedium, utmCampaign].filter(Boolean).join('/');
  if (tags) return tags.replace(/\//g, '_');
  try {
    return referrer ? new URL(referrer).hostname.replace(/^www\./, '') : null;
  } catch {
    return null;
  }
}

function send(
  ref: VisitorRef,
  name: BrowserEvent,
  where: { screen: Screen; item: string | null },
  extra: { action?: Action; seconds?: number } = {},
): void {
  navigator.sendBeacon?.(
    '/api/events/view',
    JSON.stringify({ ...ref, name, ...where, ...extra, source: sourceNow() }),
  );
}

/** The same thing twice within a second is one thing. */
let last = { what: '', at: 0 };

export function track(name: BrowserEvent, detail: { item?: string; action?: Action } = {}): void {
  const ref = visitorRef();
  if (!ref) return;
  const here = screenOf(sitePath());
  const where = { screen: here.screen, item: detail.item ?? here.item };
  const what = `${name} ${where.screen} ${where.item} ${detail.action}`;
  if (what === last.what && Date.now() - last.at < 1000) return;
  last = { what, at: Date.now() };
  send(ref, name, where, { action: detail.action });
}

const INPUTS = ['pointerdown', 'pointermove', 'keydown', 'scroll', 'wheel', 'touchstart'] as const;

/**
 * Times the screen now open. Call the result when it is left. Time is reported whenever the page
 * is hidden or left; time before "Accept" is not counted.
 */
export function timeScreen(): () => void {
  const here = screenOf(sitePath());
  const fresh = () => createMeter(Date.now(), document.visibilityState === 'visible');
  let meter = fresh();
  const report = () => {
    const seconds = meter.take(Date.now());
    const ref = seconds ? visitorRef() : null;
    if (ref) send(ref, 'time', here, { seconds });
  };
  const input = () => meter.input(Date.now());
  const visibility = () => {
    if (document.visibilityState !== 'hidden') return meter.show(Date.now());
    meter.hide(Date.now());
    report();
  };
  const options = { capture: true, passive: true };
  INPUTS.forEach((type) => document.addEventListener(type, input, options));
  document.addEventListener('visibilitychange', visibility);
  const unsubscribe = subscribeChoice(() => {
    meter = fresh();
  });
  return () => {
    report();
    INPUTS.forEach((type) => document.removeEventListener(type, input, options));
    document.removeEventListener('visibilitychange', visibility);
    unsubscribe();
  };
}
