'use client';

import { Link } from '@/i18n/navigation';
import { X } from 'lucide-react';
import { useCurrency } from '@/components/providers/currency-provider';
import { useAreaUnit } from '@/components/providers/device-provider';
import { activeFilters, clearedParams, type FilterNames } from '@/lib/active-filters';
import { listingsHref, type ListingsParams } from '@/lib/listings-params';
import { useT } from '@/i18n/t';

/** What is filtering the list right now, each removable without opening the panel. */
export function ActiveFilters({ params, names }: { params: ListingsParams; names: FilterNames }) {
  const t = useT();
  const [unit] = useAreaUnit();
  const { money } = useCurrency();
  const list = activeFilters(params, names, unit, money, t);
  if (!list.length) return null;

  return (
    <ul aria-label={t('Filters applied')} className="flex flex-wrap items-center gap-sm">
      {list.map((f) => (
        <li key={f.key}>
          <Link
            href={f.href}
            scroll={false}
            aria-label={t('Remove filter: {name}', { name: f.label })}
            className="inline-flex min-h-[40px] items-center gap-xs rounded-full bg-primary-container pr-sm pl-md text-label-md text-on-primary-container hover:bg-primary-tint"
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
            className="inline-flex min-h-[40px] items-center gap-xs px-sm text-label-md text-primary hover:underline"
          >
            <X className="size-4" aria-hidden="true" />
            {t('Clear all')}
          </Link>
        </li>
      ) : null}
    </ul>
  );
}
