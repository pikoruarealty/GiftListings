'use client';

import { Cookie } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useOpenCookieSettings } from './privacy-provider';

/** Looks like the links around it: in the footer and the menu. */
export function CookieSettingsButton({ className }: { className?: string }) {
  const open = useOpenCookieSettings();
  return (
    <button
      type="button"
      onClick={open}
      className={cn('inline-flex items-center gap-sm', className)}
    >
      <Cookie className="size-4" aria-hidden="true" />
      Cookie settings
    </button>
  );
}
