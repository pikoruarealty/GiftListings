'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { CommuteDestination, FilterOptions } from '@/data/types';
import type { ListingsParams } from '@/lib/listings-params';
import { useT } from '@/i18n/t';

// The panel (and the dialog library behind it) loads the first time it is opened.
const FilterPanel = dynamic(() => import('./filter-panel'), { ssr: false });

/** The one way into filtering: every filter lives in the panel this opens. */
export function FiltersButton({
  params,
  options,
  destinations,
  total,
  count,
}: {
  params: ListingsParams;
  options: FilterOptions;
  destinations: CommuteDestination[];
  total: number;
  /** How many filters are on. */
  count: number;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="secondary"
        data-track="filters"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
      >
        <SlidersHorizontal className="size-4" aria-hidden="true" />
        {t('Filters')}
        {count ? (
          <span className="-mr-xs inline-flex size-[22px] items-center justify-center rounded-full bg-on-surface text-label-md text-surface">
            {count}
          </span>
        ) : null}
      </Button>
      {open ? (
        <FilterPanel
          params={params}
          options={options}
          destinations={destinations}
          total={total}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}
