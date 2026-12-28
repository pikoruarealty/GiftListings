'use client';

/** Keeps the search the results page is showing, on this device. Draws nothing. */
import { useEffect } from 'react';
import { useDevice } from '@/components/providers/device-provider';
import type { RecentSearch } from '@/lib/recent-searches';

export function RememberSearch({ text, summary, query }: Omit<RecentSearch, 'at'>) {
  const { store } = useDevice();
  useEffect(() => {
    store.addRecentSearch({ text, summary, query });
  }, [store, text, summary, query]);
  return null;
}
