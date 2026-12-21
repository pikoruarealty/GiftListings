'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Search } from 'lucide-react';
import { useDevice } from '@/components/providers/device-provider';
import { OFFER_MODE_LABEL, offerModesForMode } from '@/lib/rules';
import type { Mode, OfferMode } from '@/data/types';
import { cn } from '@/lib/utils';

const PLACEHOLDER: Record<Mode, string> = {
  residential: 'Search "2 BHK in Block 41"',
  commercial: 'Search "office in Block 14"',
};

/**
 * The overlapping search card: Residential / Commercial tabs (links, so the mode lives in
 * the URL), Buy / Rent (or Lease) pills, and the search box. Mount it with `key={mode}` so
 * the pills reset when the mode changes.
 */
export function SearchCard({ mode }: { mode: Mode }) {
  const router = useRouter();
  const { store } = useDevice();
  const [offer, setOffer] = useState<OfferMode>('buy');
  const [query, setQuery] = useState('');
  const offers = offerModesForMode(mode);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (q) store.addRecentSearch(q);
    const params = new URLSearchParams({ mode, offer });
    if (q) params.set('q', q);
    router.push(`/listings?${params.toString()}`);
  };

  const tab = (value: Mode, label: string) => (
    <Link
      href={value === 'residential' ? '/' : `/?mode=${value}`}
      replace
      scroll={false}
      aria-current={mode === value ? 'page' : undefined}
      className={cn(
        'flex min-h-[44px] items-center justify-center border-b-2 text-label-lg',
        mode === value
          ? 'border-primary text-primary'
          : 'border-transparent text-on-surface-variant',
      )}
    >
      {label}
    </Link>
  );

  return (
    <section className="relative z-20 -mt-16 px-lg pb-md lg:-mt-20 lg:px-8">
      <div className="mx-auto flex max-w-[880px] flex-col gap-md rounded-md border border-outline-variant bg-surface-container-lowest p-md lg:rounded-xl lg:p-6 lg:shadow-sm">
        <nav
          aria-label="Property type"
          className="grid grid-cols-2 border-b border-outline-variant"
        >
          {tab('residential', 'Residential')}
          {tab('commercial', 'Commercial')}
        </nav>

        <div className="flex items-center gap-sm" role="group" aria-label="Offer type">
          {offers.map((o) => (
            <button
              key={o}
              type="button"
              aria-pressed={offer === o}
              onClick={() => setOffer(o)}
              className={cn(
                'relative min-h-[36px] rounded-full border px-md text-label-md after:absolute after:inset-x-0 after:-inset-y-1 after:content-[""]',
                offer === o
                  ? 'border-primary bg-primary-tint text-primary'
                  : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant',
              )}
            >
              {OFFER_MODE_LABEL[o]}
            </button>
          ))}
        </div>

        <form
          onSubmit={submit}
          role="search"
          className="flex items-center gap-xs rounded-lg border border-outline-variant bg-surface-container-lowest py-1 pr-1 pl-md focus-within:border-primary focus-within:ring-1 focus-within:ring-primary"
        >
          <Search className="size-5 shrink-0 text-on-surface-variant" aria-hidden="true" />
          <label htmlFor="home-search" className="sr-only">
            Search projects
          </label>
          <input
            id="home-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={PLACEHOLDER[mode]}
            enterKeyHint="search"
            className="min-h-[40px] min-w-0 flex-1 border-0 bg-transparent p-0 text-body-md text-on-surface placeholder:text-on-surface-variant focus:ring-0 focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Search listings"
            className="inline-flex size-[44px] shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary hover:bg-[#0b4d5b]"
          >
            <Search className="size-5" aria-hidden="true" />
          </button>
        </form>
      </div>
    </section>
  );
}
