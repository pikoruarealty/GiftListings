'use client';

import dynamic from 'next/dynamic';
import { useState, useTransition } from 'react';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SegmentedControl } from '@/components/ui/segmented-control';
import type { BookingFilter, InventoryOptions, InventoryQuery } from '@/data/types';
import { useRouter } from '@/i18n/navigation';
import { useT } from '@/i18n/t';
import { inventoryHref, narrowing } from '@/lib/inventory-params';
import { cn } from '@/lib/utils';
import { FilterFields } from './filter-fields';

// Sheets load on first open: they bring the dialog library with them.
const FilterSheet = dynamic(() => import('./filter-sheet'), { ssr: false });

/** Booked or not beside the filters: a button and sheet on phones, a row of selects on desktop. */
export function UnitFilters({
  query,
  options,
}: {
  query: InventoryQuery;
  options: InventoryOptions;
}) {
  const t = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [waiting, start] = useTransition();
  const go = (next: InventoryQuery) =>
    start(() => router.replace(inventoryHref(next), { scroll: false }));
  const set = narrowing(query);

  return (
    <div className={cn('flex flex-col gap-md', waiting && 'opacity-60')} aria-busy={waiting}>
      <div className="flex flex-wrap items-center gap-sm">
        <SegmentedControl<BookingFilter>
          label={t('Which units')}
          value={query.status}
          onChange={(status) => go({ ...query, status })}
          options={[
            { value: 'not_booked', label: t('Not booked') },
            { value: 'booked', label: t('Booked') },
            { value: 'all', label: t('All') },
          ]}
        />
        <Button variant="secondary" className="lg:hidden" onClick={() => setOpen(true)}>
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          {set ? t('Filters ({count})', { count: set }) : t('Filters')}
        </Button>
        {set ? (
          <Button variant="tertiary" onClick={() => go({ mode: query.mode, status: query.status })}>
            <RotateCcw className="size-4" aria-hidden="true" />
            {t('Clear')}
          </Button>
        ) : null}
      </div>
      <div className="hidden grid-cols-5 gap-md lg:grid">
        <FilterFields
          query={query}
          options={options}
          onChange={(patch) => go({ ...query, ...patch })}
        />
      </div>
      {open ? (
        <FilterSheet
          query={query}
          options={options}
          onClose={() => setOpen(false)}
          onApply={(next) => {
            setOpen(false);
            go(next);
          }}
        />
      ) : null}
    </div>
  );
}
