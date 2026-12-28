import type { Unit } from '@/lib/calc/types';
import { useT } from '@/i18n/t';

/** The unit as a box shows it, before or after the figure. */
export function useAffixes() {
  const t = useT();
  return (money: boolean, unit?: Unit) => {
    const after: Partial<Record<Unit, string>> = {
      percent: '%',
      sqft: 'sq ft',
      perSqft: t('/ sq ft'),
      monthly: t('/ month'),
      months: t('months'),
      years: t('years'),
    };
    return {
      prefix: money || unit === 'perSqft' ? '₹' : undefined,
      suffix: unit ? after[unit] : undefined,
    };
  };
}
