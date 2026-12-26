'use client';

import { ListChecks } from 'lucide-react';
import { useOpenFinder } from '@/components/match/finder-provider';
import { Button } from '@/components/ui/button';
import { useT } from '@/i18n/t';

/** The way into the three questions from a screen. */
export function FinderButton({ className }: { className?: string }) {
  const t = useT();
  const open = useOpenFinder();
  return (
    <Button variant="tertiary" onClick={open} aria-haspopup="dialog" className={className}>
      <ListChecks className="size-4" aria-hidden="true" />
      {t('Help me choose')}
    </Button>
  );
}
