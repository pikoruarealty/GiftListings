'use client';

/**
 * Confirm (email) and stop, on the private page of an alert or a followed project. The actions
 * and the words come from the page.
 */
import { useState, useTransition } from 'react';
import { BellOff, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRouter } from '@/i18n/navigation';
import { useT } from '@/i18n/t';

export interface SubscriptionWords {
  /** Its state now, as a sentence. */
  state: string;
  confirm: string;
  stop: string;
}

export function AlertControls({
  id,
  waiting,
  confirmed,
  stopped,
  words,
  confirm,
  stop,
}: {
  id: string;
  /** Waiting for the confirm button. It is a button because mail scanners open links. */
  waiting: boolean;
  confirmed: boolean;
  stopped: boolean;
  words: SubscriptionWords;
  confirm: (id: string) => Promise<boolean>;
  stop: (id: string) => Promise<boolean>;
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

  return (
    <div className="mt-md flex flex-col items-start gap-sm border-y border-outline-variant py-md">
      <p className="text-title-sm text-on-surface" aria-live="polite">
        {words.state}
      </p>
      {failed ? (
        <p role="alert" className="text-body-sm text-danger">
          {t('Something went wrong. Please try again, or call us.')}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-sm">
        {waiting ? (
          <Button onClick={() => run(confirm)} disabled={busy}>
            <Check className="size-4" aria-hidden="true" />
            {words.confirm}
          </Button>
        ) : null}
        {!stopped && (confirmed || waiting) ? (
          <Button variant="secondary" onClick={() => run(stop)} disabled={busy}>
            <BellOff className="size-4" aria-hidden="true" />
            {words.stop}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
