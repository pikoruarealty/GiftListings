'use client';

import { useEffect } from 'react';
import { captureAttribution } from '@/lib/attribution';
import { track } from '@/lib/analytics/track';

/** wa.me with a number is a chat with us; without one it is the visitor sharing a page. */
function channelOf(href: string): 'call' | 'whatsapp' | null {
  if (href.startsWith('tel:')) return 'call';
  return /^https:\/\/wa\.me\/\d/.test(href) ? 'whatsapp' : null;
}

/**
 * Counts taps on every Call and WhatsApp link, wherever it is, without touching the link: it
 * opens as it always did.
 */
export function ContactClicks() {
  useEffect(() => {
    function note(event: MouseEvent) {
      const link = (event.target as Element | null)?.closest?.('a[href]');
      // An advertiser's number is not ours.
      if (link?.closest('[data-ad]')) return;
      const channel = link ? channelOf(link.getAttribute('href')!) : null;
      if (!channel) return;
      const onProject = /\/projects\/([a-z0-9-]+)/.exec(window.location.pathname);
      const body = {
        channel,
        projectSlug: link!.getAttribute('data-project') ?? onProject?.[1] ?? null,
        pageUrl: window.location.href,
        attribution: captureAttribution(),
      };
      navigator.sendBeacon?.('/api/events/contact-click', JSON.stringify(body));
      track(channel, { item: body.projectSlug ?? undefined });
    }
    document.addEventListener('click', note, true);
    return () => document.removeEventListener('click', note, true);
  }, []);
  return null;
}
