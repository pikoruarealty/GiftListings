'use client';

import { useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import type { InventoryOptions, InventoryQuery } from '@/data/types';
import { useT } from '@/i18n/t';
import { FilterFields } from './filter-fields';

/** The phone's filters: drafted here, applied together. */
export default function FilterSheet({
  query,
  options,
  onApply,
  onClose,
}: {
  query: InventoryQuery;
  options: InventoryOptions;
  onApply: (query: InventoryQuery) => void;
  onClose: () => void;
}) {
  const t = useT();
  const [draft, setDraft] = useState(query);
  return (
    <Sheet isOpen onOpenChange={(open) => !open && onClose()} title={t('Filters')}>
      <div className="grid grid-cols-2 gap-md pb-lg">
        <FilterFields
          query={draft}
          options={options}
          onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
        />
      </div>
      <div className="flex gap-sm">
        <Button
          variant="secondary"
          onClick={() => setDraft({ mode: query.mode, status: query.status })}
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          {t('Clear')}
        </Button>
        <Button className="flex-1" onClick={() => onApply(draft)}>
          <Check className="size-4" aria-hidden="true" />
          {t('Show units')}
        </Button>
      </div>
    </Sheet>
  );
}
