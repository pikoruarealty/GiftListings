import { ChipLink, ChipRow } from '@/components/ui/chip';
import type { Mode } from '@/data/types';

/** Residential / Commercial, as links so the choice lives in the address. */
export function ModeChips({ mode, hrefFor }: { mode: Mode; hrefFor: (mode: Mode) => string }) {
  return (
    <ChipRow aria-label="Property type" role="group">
      {(['residential', 'commercial'] as const).map((m) => (
        <ChipLink key={m} href={hrefFor(m)} selected={mode === m} replace scroll={false}>
          {m === 'residential' ? 'Residential' : 'Commercial'}
        </ChipLink>
      ))}
    </ChipRow>
  );
}
