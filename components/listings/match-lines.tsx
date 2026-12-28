'use client';

import { Check, Info } from 'lucide-react';
import { useCurrency } from '@/components/providers/currency-provider';
import { useAreaUnit } from '@/components/providers/device-provider';
import type { MatchPoint } from '@/data/types';
import { matchWording } from '@/lib/match/wording';
import { useT } from '@/i18n/t';

/** Under a card's location: what of the search this project has, and what it lacks. */
export function MatchLines({ points }: { points: MatchPoint[] }) {
  const t = useT();
  const [unit] = useAreaUnit();
  const { money } = useCurrency();
  const { fits, differs } = matchWording(points, t, money, unit);
  if (!fits.length && !differs.length) return null;

  return (
    <div className="flex flex-col gap-[2px] pt-xs text-body-sm">
      {fits.length ? (
        <p className="flex items-start gap-xs text-on-surface">
          <Check className="mt-[3px] size-4 shrink-0" aria-hidden="true" />
          <span className="sr-only">{t('Matches your search:')}</span>
          {fits.join(', ')}
        </p>
      ) : null}
      {differs.length ? (
        <p className="flex items-start gap-xs text-on-surface-variant">
          <Info className="mt-[3px] size-4 shrink-0" aria-hidden="true" />
          <span className="sr-only">{t('To check:')}</span>
          {differs.join(', ')}
        </p>
      ) : null}
    </div>
  );
}
