'use client';

import { Link } from '@/i18n/navigation';
import { useState } from 'react';
import { FinderButton } from '@/components/match/finder-button';
import { PropertySearchBar } from '@/components/search/property-search-bar';
import { OFFER_MODE_LABEL, offerModesForMode } from '@/lib/rules';
import type { FilterOptions, Mode, OfferMode, PopularSearch } from '@/data/types';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/t';

/**
 * The overlapping search card: Residential / Commercial tabs (links, so the mode lives in
 * the URL) and the search bar with the Buy / Rent (or Lease) pills in it. Mount it with `key={mode}` so
 * the pills reset when the mode changes.
 */
export function SearchCard({
  mode,
  blocks,
  zones,
  popular,
}: {
  mode: Mode;
  blocks: FilterOptions['blocks'];
  zones: FilterOptions['zones'];
  popular: PopularSearch[];
}) {
  const t = useT();
  const [offer, setOffer] = useState<OfferMode>('buy');
  const offers = offerModesForMode(mode);

  const tab = (value: Mode, label: string) => (
    <Link
      href={value === 'residential' ? '/' : `/?mode=${value}`}
      replace
      scroll={false}
      aria-current={mode === value ? 'page' : undefined}
      className={cn(
        'flex min-h-[44px] items-center justify-center rounded-[8px] px-xl text-label-lg',
        mode === value
          ? 'bg-surface-container-lowest text-primary shadow-card'
          : 'text-on-surface-variant hover:text-on-surface',
      )}
    >
      {t(label)}
    </Link>
  );

  return (
    <section className="relative z-20 -mt-16 px-lg lg:-mt-20 lg:px-8">
      <div className="mx-auto flex max-w-[1040px] flex-col gap-lg rounded-xl border border-outline-variant bg-surface-container-lowest p-lg shadow-raised lg:p-6">
        <nav
          aria-label={t('Property type')}
          className="grid grid-cols-2 gap-xs rounded-md bg-surface-container-low p-xs lg:self-center"
        >
          {tab('residential', 'Residential')}
          {tab('commercial', 'Commercial')}
        </nav>

        <PropertySearchBar
          mode={mode}
          offer={offer}
          blocks={blocks}
          zones={zones}
          popular={popular}
          lead={
            <div className="flex items-center gap-sm" role="group" aria-label={t('Offer type')}>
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
                  {t(OFFER_MODE_LABEL[o])}
                </button>
              ))}
            </div>
          }
        />
        <FinderButton className="self-center" />
      </div>
    </section>
  );
}
