'use client';

import { useEffect } from 'react';
import { usePathname } from '@/i18n/navigation';
import { ACTIONS, linkAction, type Action } from '@/lib/analytics/events';
import { sitePath, timeScreen, track } from '@/lib/analytics/track';
import { subscribeChoice } from '@/lib/privacy-choice';

const TAPPABLE =
  '[data-track], a[href], button, summary, select, [role="tab"], [role="radio"], input[type="checkbox"]';

/** What a tap was, from a fixed list. Never its words: a button can show what someone typed. */
function actionOf(element: Element): Action | null {
  const named = element.getAttribute('data-track') as Action | null;
  if (named && ACTIONS.includes(named)) return named;
  const href = element.getAttribute('href');
  if (href) {
    // Calls and WhatsApp have their own count (`contact-clicks`).
    if (/^(tel:|https:\/\/wa\.me\/\d)/.test(href)) return null;
    if (href.startsWith('#')) return 'section';
    if (!href.startsWith('/')) return 'link';
    return linkAction(sitePath(href));
  }
  if (element.getAttribute('role') === 'tab') return 'tab';
  return 'button';
}

/**
 * For those who accepted the browsing record: each screen opened, the time spent on it and what
 * was tapped. Draws nothing.
 */
export function AnalyticsTracker() {
  const path = usePathname();
  useEffect(() => {
    track('view');
    const stop = timeScreen();
    // Accepting on the banner counts the screen it was accepted on.
    const unsubscribe = subscribeChoice(() => track('view'));
    return () => {
      stop();
      unsubscribe();
    };
  }, [path]);

  useEffect(() => {
    const tap = (event: MouseEvent) => {
      const element = (event.target as Element | null)?.closest?.(TAPPABLE);
      const action = element ? actionOf(element) : null;
      if (action) track('click', { action });
    };
    const search = (event: Event) => {
      if ((event.target as Element).getAttribute('role') === 'search') {
        track('click', { action: 'search' });
      }
    };
    document.addEventListener('click', tap, true);
    document.addEventListener('submit', search, true);
    return () => {
      document.removeEventListener('click', tap, true);
      document.removeEventListener('submit', search, true);
    };
  }, []);
  return null;
}
