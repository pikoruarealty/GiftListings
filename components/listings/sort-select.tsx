'use client';

import { useRouter } from '@/i18n/navigation';
import { useT } from '@/i18n/t';

const OPTIONS = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'possession', label: 'Possession date' },
] as const;

/** Sort dropdown. `hrefs` are prebuilt on the server so the URL stays the source of truth. */
export function SortSelect({ value, hrefs }: { value: string; hrefs: Record<string, string> }) {
  const t = useT();
  const router = useRouter();
  return (
    <label className="flex items-center gap-sm text-body-sm text-on-surface-variant">
      {t('Sort')}
      <select
        value={value}
        onChange={(e) => router.push(hrefs[e.target.value])}
        className="min-h-[44px] rounded-md border border-field bg-surface-container-lowest px-md text-label-lg text-on-surface hover:border-on-surface"
      >
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {t(o.label)}
          </option>
        ))}
      </select>
    </label>
  );
}
