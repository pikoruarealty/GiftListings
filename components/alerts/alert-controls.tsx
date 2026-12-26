'use client';

/** Confirm (email) and stop, on the alert's own page. */
import { useState, useTransition } from 'react';
import { BellOff, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { confirmAlertAction, stopAlertAction } from '@/data/alert-actions';
import { useRouter } from '@/i18n/navigation';
import { useT } from '@/i18n/t';

export function AlertControls({
  id,
  waiting,
  confirmed,
  stopped,
}: {
  id: string;
  /** Waiting for the confirm button. It is a button because mail scanners open links. */
  waiting: boolean;
  confirmed: boolean;
  stopped: boolean;
}) {
  const t = useT();
  const router = useRouter();
  const [busy, start] = useTransition();
  const [failed, setFailed] = useState(false);
  const run = (action: (id: string) => Promise<boolean>) =>
    start(async () => {
      setFailed(!(await action(id).catch(() => false)));
      router.refresh();
    });

  const state = waiting
    ? 'Confirm it to start the alerts.'
    : stopped
      ? 'This alert is off.'
      : 'This alert is on. At most one message a day, only when something new matches.';

  return (
    <div className="mt-md flex flex-col items-start gap-sm border-y border-outline-variant py-md">
      <p className="text-title-sm text-on-surface" aria-live="polite">
        {t(state)}
      </p>
      {failed ? (
        <p role="alert" className="text-body-sm text-danger">
          {t('Something went wrong. Please try again, or call us.')}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-sm">
        {waiting ? (
          <Button onClick={() => run(confirmAlertAction)} disabled={busy}>
            <Check className="size-4" aria-hidden="true" />
            {t('Confirm the alert')}
          </Button>
        ) : null}
        {!stopped && (confirmed || waiting) ? (
          <Button variant="secondary" onClick={() => run(stopAlertAction)} disabled={busy}>
            <BellOff className="size-4" aria-hidden="true" />
            {t('Stop alerts')}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
