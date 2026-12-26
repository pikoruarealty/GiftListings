'use client';

/** Under the filters: the offer to be told when something new matches them. */
import dynamic from 'next/dynamic';
import { useState } from 'react';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { AlertChannels } from '@/lib/alerts/config';
import { useT } from '@/i18n/t';

// The sheet loads the first time it is opened.
const AlertSheet = dynamic(() => import('./alert-sheet'), { ssr: false });

export function AlertPrompt({ query, channels }: { query: string; channels: AlertChannels }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-sm flex flex-wrap items-center justify-between gap-sm">
      <p className="text-body-md text-on-surface-variant">
        {t('Want to hear when something new matches this?')}
      </p>
      <Button variant="secondary" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <Bell className="size-4" aria-hidden="true" />
        {t('Get alerts')}
      </Button>
      {open ? (
        <AlertSheet query={query} channels={channels} onClose={() => setOpen(false)} />
      ) : null}
    </div>
  );
}
