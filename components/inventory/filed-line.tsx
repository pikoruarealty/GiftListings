import { TriangleAlert } from 'lucide-react';
import type { FilingDates } from '@/data/types';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';
import { formatDate } from '@/lib/format';

/** When the figures are from. A filing over a year old says so, in words and with a mark. */
export function FiledLine({ filedOn, checkedOn, old }: FilingDates) {
  const t = useT();
  const date = (day: string) => localWords(formatDate(day), t) ?? '';
  return (
    <p className="text-body-sm text-on-surface-variant">
      {t('Filed with GujRERA on {date}. Last checked {checked}.', {
        date: date(filedOn),
        checked: date(checkedOn),
      })}
      {old ? (
        <span className="mt-xs flex items-start gap-xs text-on-caution-container">
          <TriangleAlert className="mt-[3px] size-4 shrink-0" aria-hidden="true" />
          {t('This filing is over a year old: bookings may have changed since.')}
        </span>
      ) : null}
    </p>
  );
}
