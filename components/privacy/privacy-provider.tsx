'use client';

/** The cookie banner, and the way back to its settings from anywhere on the site. */
import { createContext, useCallback, useContext, useState, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from '@/i18n/navigation';
import { rawChoice, parseChoice, saveChoice, subscribeChoice } from '@/lib/privacy-choice';
import { ConsentBanner } from './consent-banner';

// The sheet loads the first time it is opened.
const CookieSettings = dynamic(() => import('./cookie-settings'), { ssr: false });

const Open = createContext<() => void>(() => {});

export const useOpenCookieSettings = () => useContext(Open);

export function PrivacyProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const openSettings = useCallback(() => setOpen(true), []);
  const answer = useCallback(
    (accepted: boolean) => saveChoice({ campaign: accepted, analytics: accepted }),
    [],
  );
  // The server does not know the answer, so it renders no banner.
  const raw = useSyncExternalStore(subscribeChoice, rawChoice, () => undefined);
  const staff = usePathname().startsWith('/admin');
  const asking = raw !== undefined && !parseChoice(raw) && !open && !staff;

  return (
    <Open.Provider value={openSettings}>
      {children}
      {asking ? <ConsentBanner onChoose={openSettings} onAnswer={answer} /> : null}
      {open ? <CookieSettings onClose={() => setOpen(false)} /> : null}
    </Open.Provider>
  );
}
