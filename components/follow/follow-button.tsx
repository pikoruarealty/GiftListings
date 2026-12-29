'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useT } from '@/i18n/t';
import type { AlertChannels } from '@/lib/alerts/config';

// The sheet loads the first time it is opened.
const FollowSheet = dynamic(() => import('./follow-sheet'), { ssr: false });

export function FollowButton({
  project,
  channels,
}: {
  project: { slug: string; name: string };
  channels: AlertChannels;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <Bell className="size-4" aria-hidden="true" />
        {t('Get updates')}
      </Button>
      {open ? (
        <FollowSheet project={project} channels={channels} onClose={() => setOpen(false)} />
      ) : null}
    </>
  );
}
