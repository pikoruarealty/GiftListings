'use client';

import { HoverCard } from '@astryxdesign/core/HoverCard';
import './astryx-styles';
import { cn } from '@/lib/utils';

/**
 * Extra, read-only detail behind a small button: it opens on hover or keyboard focus, and on a
 * tap where there is no hover. Nothing a visitor must see belongs only here.
 */
export function HoverNote({
  label,
  trigger,
  className,
  children,
}: {
  /** What the button and the card are called. */
  label: string;
  trigger: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <HoverCard
      label={label}
      placement="below"
      alignment="start"
      touchTrigger="tap"
      focusTrigger="always"
      delay={150}
      content={<div className="w-[min(20rem,80vw)] p-md text-left">{children}</div>}
    >
      <button
        type="button"
        aria-label={label}
        className={cn(
          'inline-flex min-h-[44px] items-center gap-xs rounded-md text-label-lg text-primary',
          className,
        )}
      >
        {trigger}
      </button>
    </HoverCard>
  );
}
