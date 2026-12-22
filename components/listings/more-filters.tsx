'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { Clock, SlidersHorizontal } from 'lucide-react';
import { Chip } from '@/components/ui/chip';
import type { CommuteDestination, FilterOptions } from '@/data/types';
import type { ListingsParams } from '@/lib/listings-params';

// The sheet (and the dialog library behind it) loads the first time it is opened.
const FilterSheet = dynamic(() => import('./filter-sheet').then((m) => m.FilterSheet), {
  ssr: false,
});

/** The two buttons that open the full filter sheet and the commute panel. */
export function MoreFilters({
  params,
  options,
  destinations,
}: {
  params: ListingsParams;
  options: FilterOptions;
  destinations: CommuteDestination[];
}) {
  const [open, setOpen] = useState<'all' | 'commute' | null>(null);
  const count = [
    params.blockSlugs.length,
    params.developerSlug,
    params.minPriceInr || params.maxPriceInr,
    params.minAreaSqft || params.maxAreaSqft,
    params.possessionYear,
    params.amenityIds.length,
    params.maxMetroKm,
    params.reraOnly,
    params.withPhotos,
  ].filter(Boolean).length;

  return (
    <>
      <div className="flex flex-wrap gap-sm">
        <Chip selected={count > 0} onClick={() => setOpen('all')} aria-haspopup="dialog">
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          All filters{count ? ` (${count})` : ''}
        </Chip>
        <Chip selected={!!params.commute} onClick={() => setOpen('commute')} aria-haspopup="dialog">
          <Clock className="size-4" aria-hidden="true" />
          Commute time
        </Chip>
      </div>

      {open ? (
        <FilterSheet
          section={open}
          params={params}
          options={options}
          destinations={destinations}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </>
  );
}
