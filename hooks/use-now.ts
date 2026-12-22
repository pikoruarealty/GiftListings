'use client';

import { useMemo, useSyncExternalStore } from 'react';

const MINUTE = 60_000;

function subscribe(onChange: () => void) {
  const id = window.setInterval(onChange, 10_000);
  // Timers are throttled in background tabs: catch up as soon as the tab is back.
  document.addEventListener('visibilitychange', onChange);
  return () => {
    window.clearInterval(id);
    document.removeEventListener('visibilitychange', onChange);
  };
}

/** The current time, rounded up to the minute. Null on the server and during hydration. */
export function useNow(): Date | null {
  const minute = useSyncExternalStore(
    subscribe,
    () => Math.ceil(Date.now() / MINUTE),
    () => null,
  );
  return useMemo(() => (minute == null ? null : new Date(minute * MINUTE)), [minute]);
}
