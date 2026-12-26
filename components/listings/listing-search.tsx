'use client';

/**
 * The search at the top of the results, filled with what was typed, to change and run again.
 * A new search starts afresh: only the Residential or Commercial side is kept.
 */
import { useState } from 'react';
import { understandAction } from '@/app/actions';
import { useDevice } from '@/components/providers/device-provider';
import { SearchBox } from '@/components/search/search-box';
import { useRouter } from '@/i18n/navigation';
import type { Mode } from '@/data/types';

export function ListingSearch({ initial, mode }: { initial: string; mode: Mode }) {
  const router = useRouter();
  const { store } = useDevice();
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);
  const side = mode === 'commercial' ? 'mode=commercial' : '';

  const search = async () => {
    const q = text.trim();
    if (!q) return router.push(side ? `/listings?${side}` : '/listings');
    store.addRecentSearch(q);
    setBusy(true);
    try {
      router.push(await understandAction(q, side));
    } catch {
      router.push(`/listings?${new URLSearchParams(side)}&q=${encodeURIComponent(q)}`);
    } finally {
      setBusy(false);
    }
  };

  return <SearchBox value={text} onChange={setText} onSubmit={search} busy={busy} />;
}
