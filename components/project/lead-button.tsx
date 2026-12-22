'use client';

import { createContext, useCallback, useContext, useState } from 'react';
import dynamic from 'next/dynamic';
import { CalendarDays } from 'lucide-react';
import { useToast } from '@/components/providers/toast-provider';
import { Button, type ButtonProps } from '@/components/ui/button';
import { useNow } from '@/hooks/use-now';
import { cn } from '@/lib/utils';
import { earliestVisitText } from '@/lib/visit-slots';
import type { LeadProject, LeadUnit } from './site-visit-sheet';

// The sheet (and the form library behind it) loads the first time it is opened.
const SiteVisitSheet = dynamic(() => import('./site-visit-sheet'), { ssr: false });

export type LeadIntent = 'price' | 'brochure' | 'visit';

type Open = (intent: LeadIntent, configurationId?: string) => void;

const LeadContext = createContext<Open | null>(null);

/** Owns the project page's forms, so any button on the page can open them. */
export function LeadProvider({
  project,
  units,
  children,
}: {
  project: LeadProject;
  units: LeadUnit[];
  children: React.ReactNode;
}) {
  const { showToast } = useToast();
  const [visit, setVisit] = useState<{ unitId?: string } | null>(null);

  const open = useCallback<Open>(
    (intent, configurationId) => {
      if (intent === 'visit') setVisit({ unitId: configurationId });
      // Price and brochure forms are the rest of stop 2B-2.
      else showToast('This form is coming in the next update.');
    },
    [showToast],
  );

  return (
    <LeadContext.Provider value={open}>
      {children}
      {visit ? (
        <SiteVisitSheet
          project={project}
          units={units}
          initialUnitId={visit.unitId}
          onClose={() => setVisit(null)}
        />
      ) : null}
    </LeadContext.Provider>
  );
}

/** The one button behind every form-based action on the project page. */
export function LeadButton({
  intent,
  configurationId,
  ...props
}: Omit<ButtonProps, 'onClick'> & { intent: LeadIntent; configurationId?: string }) {
  const open = useContext(LeadContext);
  if (!open) throw new Error('LeadButton must be used inside <LeadProvider>');
  return <Button onClick={() => open(intent, configurationId)} {...props} />;
}

/**
 * The two-line visit button. The second line names the earliest slot, worked out in the
 * browser because the page itself is built in advance.
 */
export function VisitButton({
  compact = false,
  className,
}: {
  /** For the phone bottom bar. */
  compact?: boolean;
  className?: string;
}) {
  const now = useNow();
  const earliest = now ? earliestVisitText(now) : null;
  const short = earliest?.replace(' at ', ', ');

  return (
    <LeadButton
      intent="visit"
      variant="secondary"
      className={cn(
        'flex-col gap-0 border-2 bg-primary-container py-0 text-on-primary-container hover:bg-primary-tint',
        // Exactly as tall as the Call button beside it.
        compact ? 'min-h-[52px] px-xs' : 'min-h-[52px] w-full',
        className,
      )}
    >
      {/* The icon sits with the main line only; the time line is centred under both. */}
      <span className="flex items-center gap-xs text-label-lg">
        <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
        {compact ? 'Book visit' : 'Book a site visit'}
      </span>
      <span className="text-[11px] leading-[14px] font-normal first-letter:uppercase">
        {compact
          ? (short ?? 'Pick a time')
          : earliest
            ? `As early as ${earliest}`
            : 'Pick your date and time'}
      </span>
    </LeadButton>
  );
}
