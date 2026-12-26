'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { activeFilters } from '@/lib/active-filters';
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
}: {
  params: ListingsParams;
  options: FilterOptions;
  destinations: CommuteDestination[];
  total: number;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  // The search text is shown as its own token, not counted as a filter.
  const count = activeFilters(params, options).filter((f) => f.key !== 'q').length;

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <SlidersHorizontal className="size-4" aria-hidden="true" />
        {t('Filters')}
        {count ? ` (${count})` : ''}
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
