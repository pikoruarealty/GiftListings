'use client';

/**
 * The three questions, and the small card that offers them after a minute on the site or three
 * projects viewed. The card never covers the cookie banner or a form, and once offered it stays
 * away for 30 days.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { ListChecks, X } from 'lucide-react';
import { useDevice } from '@/components/providers/device-provider';
import { Button } from '@/components/ui/button';
import { usePathname } from '@/i18n/navigation';
import { useT } from '@/i18n/t';
import { parseChoice, rawChoice } from '@/lib/privacy-choice';
import { isTimeToOffer } from '@/lib/match/offer';
import { cn } from '@/lib/utils';

// The sheet loads the first time it is opened.
const FinderSheet = dynamic(() => import('./finder-sheet'), { ssr: false });

/** Browsing screens only: not a project, a file, a form or the admin. */
const SCREENS = [
  '/',
  '/search',
  '/listings',
  '/blocks',
  '/developers',
  '/saved',
  '/news',
  '/events',
  '/articles',
];
/** The screens with the bottom tab bar, which the card sits above. */
const TAB_SCREENS = ['/', '/search', '/blocks', '/saved'];

/** Someone is filling something in, or a sheet is open. */
const busyWithAForm = () =>
  !!document.querySelector('dialog[open], [aria-modal="true"], [data-assistant-teaser]') ||
  !!document.activeElement?.matches('input, select, textarea');

const Open = createContext<() => void>(() => {});

export const useOpenFinder = () => useContext(Open);

export function FinderProvider({ children }: { children: React.ReactNode }) {
  const t = useT();
  const path = usePathname();
  const { recentIds, finderAskedAt, store } = useDevice();
  const [open, setOpen] = useState(false);
  const [offered, setOffered] = useState(false);
  const seconds = useRef(0);
  const here = SCREENS.includes(path);

  const openFinder = useCallback(() => {
    store.noteFinderAsked();
    setOffered(false);
    setOpen(true);
  }, [store]);

  useEffect(() => {
    if (offered || open) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      seconds.current += 1;
      // No choice about cookies yet means the banner is up.
      if (!here || !parseChoice(rawChoice()) || busyWithAForm()) return;
      if (!isTimeToOffer(seconds.current, recentIds.length, finderAskedAt)) return;
      store.noteFinderAsked();
      setOffered(true);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [offered, open, here, recentIds.length, finderAskedAt, store]);

  return (
    <Open.Provider value={openFinder}>
      {children}
      {offered && here ? (
        <aside
          data-finder-offer
          aria-label={t('Help me choose')}
          className={cn(
            'fixed inset-x-0 z-40 border-t border-outline-variant bg-surface-container-lowest p-md shadow-lg',
            'lg:inset-x-auto lg:right-lg lg:bottom-[96px] lg:w-[360px] lg:rounded-lg lg:border',
            TAB_SCREENS.includes(path)
              ? 'bottom-[calc(var(--tab-bar-height)+env(safe-area-inset-bottom))]'
              : // The card's own padding, plus room for a phone's home bar.
                'bottom-0 pb-[calc(var(--spacing-md)+env(safe-area-inset-bottom))]',
          )}
        >
          <p className="text-title-sm text-on-surface">
            {t('Looking for something in particular?')}
          </p>
          <p className="text-body-sm text-on-surface-variant">
            {t('Answer three short questions and see what fits.')}
          </p>
          <div className="mt-sm flex gap-sm">
            <Button onClick={openFinder} aria-haspopup="dialog">
              <ListChecks className="size-4" aria-hidden="true" />
              {t('Start')}
            </Button>
            <Button variant="tertiary" onClick={() => setOffered(false)}>
              <X className="size-4" aria-hidden="true" />
              {t('Not now')}
            </Button>
          </div>
        </aside>
      ) : null}
      {open ? <FinderSheet onClose={() => setOpen(false)} /> : null}
    </Open.Provider>
  );
}
