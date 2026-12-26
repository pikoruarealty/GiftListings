'use client';

import { useCurrency } from '@/components/providers/currency-provider';
import { useAreaUnit } from '@/components/providers/device-provider';
import { formatArea, formatAreaRange } from '@/lib/format';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';

/**
 * Areas are stored in sq ft. These read the visitor's saved sq ft / sq m choice from the
 * device and render it. Always use them for area and per-area rates in server components.
 */
export function Area({ sqft }: { sqft: number }) {
  const [unit] = useAreaUnit();
  const t = useT();
  return <>{localWords(formatArea(sqft, unit), t)}</>;
}

export function AreaRange({ min, max }: { min: number | null; max: number | null }) {
  const [unit] = useAreaUnit();
  const t = useT();
  return <>{localWords(formatAreaRange(min, max, unit), t)}</>;
}

export function Rate({ ratePerSqftInr }: { ratePerSqftInr: number }) {
  const [unit] = useAreaUnit();
  const { rate } = useCurrency();
  return <>{rate(ratePerSqftInr, unit)}</>;
}
