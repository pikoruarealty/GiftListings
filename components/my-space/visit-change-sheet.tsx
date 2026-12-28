'use client';

import { useEffect, useState } from 'react';
import { CalendarX, Check } from 'lucide-react';
import { LeadError } from '@/components/lead/lead-steps';
import { VisitTimeFields } from '@/components/lead/visit-time-fields';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { getLeadService, getVisitSlots } from '@/data/client';
import type { EnquiryRecord, VerificationToken } from '@/data/types';
import { useNow } from '@/hooks/use-now';
import { offeredDays } from '@/lib/visit-slots';
import { useT } from '@/i18n/t';

/** Moves or cancels a booked visit. Loaded on first open. */
export default function VisitChangeSheet({
  visit,
  want,
  token,
  onClose,
  onChanged,
}: {
  visit: EnquiryRecord;
  want: 'move' | 'cancel';
  token: VerificationToken;
  onClose: () => void;
  onChanged: () => void;
}) {
  const t = useT();
  const now = useNow();
  // Undefined while the CRM's times are being asked for; null when our own hours apply.
  const [slots, setSlots] = useState<string[] | null | undefined>(undefined);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (want !== 'move') return;
    let live = true;
    getVisitSlots()
      .catch(() => null)
      .then((found) => live && setSlots(found));
    return () => {
      live = false;
    };
  }, [want]);

  const days = now && slots !== undefined ? offeredDays(now, slots) : [];
  const day = days.find((d) => d.date === date) ?? days[0];
  const slot = day?.slots.find((s) => s.time === time) ?? day?.slots[0];

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (want === 'move' && !slot) return;
    setBusy(true);
    setError(null);
    try {
      const done = await getLeadService().changeSiteVisit(
        token,
        visit.id,
        want === 'move' ? { scheduledAt: slot!.iso } : { cancel: true },
      );
      if (done) onChanged();
      else setError('This visit can no longer be changed. Please call us.');
    } catch {
      setError('Something went wrong. Please try again, or call us.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet
      isOpen
      short
      onOpenChange={(open) => (open ? null : onClose())}
      title={t(want === 'move' ? 'Change visit time' : 'Cancel visit')}
      subtitle={visit.projectName}
    >
      <form onSubmit={save} noValidate className="flex flex-col gap-md">
        {want === 'cancel' ? (
          <p className="text-body-md text-on-surface">{t('Cancel this site visit?')}</p>
        ) : day && slot ? (
          <>
            <VisitTimeFields days={days} day={day} slot={slot} onDate={setDate} onTime={setTime} />
            <p className="text-body-md text-on-surface-variant">
              {t('Our advisor will confirm the new time.')}
            </p>
          </>
        ) : (
          <Skeleton className="h-[72px]" />
        )}
        <LeadError message={error} />
        <Button type="submit" size="lg" fullWidth disabled={busy || (want === 'move' && !slot)}>
          {want === 'move' ? (
            <Check className="size-4" aria-hidden="true" />
          ) : (
            <CalendarX className="size-4" aria-hidden="true" />
          )}
          {t(want === 'move' ? 'Save new time' : 'Cancel visit')}
        </Button>
      </form>
    </Sheet>
  );
}
