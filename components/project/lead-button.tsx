'use client';

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { CalendarDays } from 'lucide-react';
import { Button, type ButtonProps } from '@/components/ui/button';
import type { LeadProject, LeadUnit } from '@/components/lead/lead-record';
import { useNow } from '@/hooks/use-now';
import { cn } from '@/lib/utils';
import { earliestVisitText } from '@/lib/visit-slots';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';

// The sheet (and the form library behind it) loads the first time it is opened.
const SiteVisitSheet = dynamic(() => import('./site-visit-sheet'), { ssr: false });

type Open = (configurationId?: string) => void;

const LeadContext = createContext<{ open: Open; crmSlots: string[] | null } | null>(null);

function useLead() {
  const lead = useContext(LeadContext);
  if (!lead) throw new Error('LeadButton must be used inside <LeadProvider>');
  return lead;
}

/** Owns the project page's visit form, so any button on the page can open it. */
export function LeadProvider({
  project,
  units,
  crmSlots,
  children,
}: {
  project: LeadProject;
  units: LeadUnit[];
  /** The CRM's visit times; null when our own hours apply. */
  crmSlots: string[] | null;
  children: React.ReactNode;
}) {
  const [visit, setVisit] = useState<{ unitId?: string } | null>(null);
  const open = useCallback<Open>((unitId) => setVisit({ unitId }), []);
  const value = useMemo(() => ({ open, crmSlots }), [open, crmSlots]);

  return (
    <LeadContext.Provider value={value}>
      {children}
      {visit ? (
        <SiteVisitSheet
          project={project}
          units={units}
          initialUnitId={visit.unitId}
          crmSlots={crmSlots}
          onClose={() => setVisit(null)}
        />
      ) : null}
    </LeadContext.Provider>
  );
}

/** Every "book a visit" button on the page. */
export function LeadButton({
  configurationId,
  ...props
}: Omit<ButtonProps, 'onClick'> & { configurationId?: string }) {
  const { open } = useLead();
  return <Button onClick={() => open(configurationId)} {...props} />;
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
  const t = useT();
  const now = useNow();
  const { crmSlots } = useLead();
  const slot = now ? earliestVisitText(now, crmSlots) : null;
  // "today at 1:00 pm" read in the visitor's language.
  const earliest = slot
    ? localWords(
        slot
          .replace(/^today/, t('today'))
          .replace(/^tomorrow/, t('tomorrow'))
          .replace(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat)/, (day) => t(day))
          .replace(' at ', ', '),
        t,
      )
    : null;

  return (
    <LeadButton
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
        {t(compact ? 'Book visit' : 'Book a site visit')}
      </span>
      <span className="text-[11px] leading-[14px] font-normal first-letter:uppercase">
        {compact
          ? (earliest ?? t('Pick a time'))
          : earliest
            ? t('As early as {time}', { time: earliest })
            : t('Pick your date and time')}
      </span>
    </LeadButton>
  );
}
