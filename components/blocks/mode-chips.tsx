import { ChipLink, ChipRow } from '@/components/ui/chip';
import type { Mode } from '@/data/types';
import { useT } from '@/i18n/t';

/** Residential / Commercial, as links so the choice lives in the address. */
export function ModeChips({ mode, hrefFor }: { mode: Mode; hrefFor: (mode: Mode) => string }) {
  const t = useT();
  return (
    <ChipRow aria-label={t('Property type')} role="group">
      {(['residential', 'commercial'] as const).map((m) => (
        <ChipLink key={m} href={hrefFor(m)} selected={mode === m} replace scroll={false}>
          {t(m === 'residential' ? 'Residential' : 'Commercial')}
        </ChipLink>
      ))}
    </ChipRow>
  );
}
