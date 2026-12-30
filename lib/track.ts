/**
 * The browsing record, browser side. Nothing is kept or sent unless the visitor accepted it on
 * the cookie banner; turning it off removes the browser's random id.
 */
import { captureAttribution } from './attribution';
import { readChoice } from './privacy-choice';
import { screenOf, VISIT_GAP_MS, type BrowserEvent, type VisitorRef } from './browsing';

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
const path = () => window.location.pathname.replace(/^\/(hi|gu)(?=\/|$)/, '') || '/';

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

/** The same thing twice within a second is one thing. */
let last = { what: '', at: 0 };

export function track(name: BrowserEvent, projectSlug?: string): void {
  const ref = visitorRef();
  if (!ref) return;
  const here = screenOf(path());
  const item = projectSlug ?? here.item;
  const what = `${name} ${here.screen} ${item}`;
  if (what === last.what && Date.now() - last.at < 1000) return;
  last = { what, at: Date.now() };
  navigator.sendBeacon?.(
    '/api/events/view',
    JSON.stringify({ ...ref, name, screen: here.screen, item, source: sourceNow() }),
  );
}
