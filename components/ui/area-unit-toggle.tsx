'use client';

import { useAreaUnit } from '@/components/providers/device-provider';
import type { AreaUnit } from '@/data/types';
import { SegmentedControl } from './segmented-control';

/** sq ft / sq m. The choice is saved on the device. */
export function AreaUnitToggle({ className }: { className?: string }) {
  const [unit, setUnit] = useAreaUnit();
  return (
    <SegmentedControl<AreaUnit>
      label="Area unit"
      className={className}
      value={unit}
      onChange={setUnit}
      options={[
        { value: 'sqft', label: 'sq ft' },
        { value: 'sqm', label: 'sq m' },
      ]}
    />
  );
}
