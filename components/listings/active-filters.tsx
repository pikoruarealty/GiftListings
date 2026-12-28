'use client';

import { Link } from '@/i18n/navigation';
import { X } from 'lucide-react';
import { useCurrency } from '@/components/providers/currency-provider';
import { useAreaUnit } from '@/components/providers/device-provider';
import { activeFilters, clearedParams } from '@/lib/active-filters';
import { listingsHref, type ListingsParams } from '@/lib/listings-params';
import type { FilterOptions } from '@/data/types';
import { quickFilterKeys } from './quick-filters';
import { useT } from '@/i18n/t';

/**
 * What is filtering the list right now, each removable without opening the panel. The ones lit in
 * the row of quick filters above are left out: tapping those takes them off.
 */
export function ActiveFilters({ params, names }: { params: ListingsParams; names: FilterOptions }) {
  const t = useT();
  const [unit] = useAreaUnit();
  const { money } = useCurrency();
  const list = activeFilters(params, names, unit, money, t);
  const quick = quickFilterKeys(params, names);
  const shown = list.filter((f) => !quick.has(f.key));
  if (!shown.length && list.length < 2) return null;

  return (
    <ul aria-label={t('Filters applied')} className="flex flex-wrap items-center gap-sm">
      {shown.map((f) => (
        <li key={f.key}>
          <Link
            href={f.href}
            scroll={false}
            aria-label={t('Remove filter: {name}', { name: f.label })}
            className="inline-flex min-h-[40px] items-center gap-xs rounded-full bg-surface-container pr-md pl-lg text-body-sm text-on-surface hover:bg-surface-container-high"
          >
            {f.label}
            <X className="size-4" aria-hidden="true" />
          </Link>
        </li>
      ))}
      {list.length > 1 ? (
        <li>
          <Link
            href={listingsHref(clearedParams({ ...params, q: undefined }))}
            scroll={false}
            className="inline-flex min-h-[40px] items-center gap-xs px-sm text-label-lg text-primary hover:underline"
          >
            <X className="size-4" aria-hidden="true" />
            {t('Clear all')}
          </Link>
        </li>
      ) : null}
    </ul>
  );
}
