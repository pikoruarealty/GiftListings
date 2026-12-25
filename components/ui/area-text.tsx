'use client';

import { useCurrency } from '@/components/providers/currency-provider';
import { useAreaUnit } from '@/components/providers/device-provider';
import { formatArea, formatAreaRange } from '@/lib/format';

/**
 * Areas are stored in sq ft. These read the visitor's saved sq ft / sq m choice from the
 * device and render it. Always use them for area and per-area rates in server components.
 */
export function Area({ sqft }: { sqft: number }) {
  const [unit] = useAreaUnit();
  return <>{formatArea(sqft, unit)}</>;
}

export function AreaRange({ min, max }: { min: number | null; max: number | null }) {
  const [unit] = useAreaUnit();
  return <>{formatAreaRange(min, max, unit)}</>;
}

export function Rate({ ratePerSqftInr }: { ratePerSqftInr: number }) {
  const [unit] = useAreaUnit();
  const { rate } = useCurrency();
  return <>{rate(ratePerSqftInr, unit)}</>;
}
