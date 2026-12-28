'use client';

import { SelectField } from '@/components/ui/select-field';
import type { VisitDay, VisitSlot } from '@/lib/visit-slots';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';

/** The date and time pair of a visit, for booking one and for moving it. */
export function VisitTimeFields({
  days,
  day,
  slot,
  onDate,
  onTime,
}: {
  days: VisitDay[];
  day: VisitDay;
  slot: VisitSlot;
  onDate: (date: string) => void;
  onTime: (time: string) => void;
}) {
  const t = useT();
  return (
    <div className="grid grid-cols-2 gap-sm">
      <SelectField
        label={t('Date')}
        value={day.date}
        onChange={onDate}
        options={days.map((d) => ({ value: d.date, label: localWords(t(d.label), t) }))}
      />
      <SelectField
        label={t('Time (India)')}
        value={slot.time}
        onChange={onTime}
        options={day.slots.map((s) => ({ value: s.time, label: s.label }))}
      />
    </div>
  );
}
