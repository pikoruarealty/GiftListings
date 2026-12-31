import { Info } from 'lucide-react';
import { useAreaUnit } from '@/components/providers/device-provider';
import { formatAreaRange } from '@/lib/format';
import { useT } from '@/i18n/t';
import { HoverNote } from './hover-note';
import { localWords } from '@/i18n/words';
import type { ReraArea } from '@/data/types';

/** "RERA area" and its (i), never parted by a line break. */
export function ReraWords() {
  const t = useT();
  return (
    <span className="whitespace-nowrap">
      {t('RERA area')}
      <span className="ml-[10px]">
        <ReraInfo />
      </span>
    </span>
  );
}

/** The two figures a RERA area is made of. It is never shown without them. */
export function ReraSplit({
  area,
  carpetMin,
  carpetMax,
}: {
  area: ReraArea;
  carpetMin: number;
  carpetMax: number | null;
}) {
  const t = useT();
  const [unit] = useAreaUnit();
  const words = (min: number, max: number | null) =>
    localWords(formatAreaRange(min, max, unit), t) ?? '';
  return (
    <>
      {t('{carpet} carpet + {balcony} balcony and terrace', {
        carpet: words(carpetMin, carpetMax),
        balcony: words(area.balconyMinSqft, area.balconyMaxSqft),
      })}
    </>
  );
}

/**
 * The (i) beside "RERA area": its meaning on hover, and on a tap on a phone. Its target is 44px
 * without making the line it sits in any taller.
 */
export function ReraInfo() {
  const t = useT();
  return (
    <HoverNote
      label={t('What RERA area means')}
      className="-mx-[10px] -my-[12px] min-w-[44px] justify-center align-middle"
      trigger={<Info className="size-4" aria-hidden="true" />}
    >
      {/* Where the button is held beside its words, the note still wraps. */}
      <p className="text-body-sm font-normal whitespace-normal text-on-surface">
        {t(
          'RERA area is our name for the carpet area plus the exclusive balcony and terrace area, both as filed with GujRERA. The RERA Act’s own carpet area leaves balconies and terraces out.',
        )}
      </p>
    </HoverNote>
  );
}
