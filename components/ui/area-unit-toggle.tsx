'use client';

import { useAreaUnit } from '@/components/providers/device-provider';
import type { AreaUnit } from '@/data/types';
import { SegmentedControl } from './segmented-control';
import { useT } from '@/i18n/t';

/** sq ft / sq m. The choice is saved on the device. */
export function AreaUnitToggle({ className }: { className?: string }) {
  const t = useT();
  const [unit, setUnit] = useAreaUnit();
  return (
    <SegmentedControl<AreaUnit>
      label={t('Area unit')}
      className={className}
      value={unit}
      onChange={setUnit}
      options={[
        { value: 'sqft', label: t('sq ft') },
        { value: 'sqm', label: t('sq m') },
      ]}
    />
  );
}
