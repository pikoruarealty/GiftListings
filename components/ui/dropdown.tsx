'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * A field-like button that opens a panel of choices. The panel expands in place on phones
 * and floats under the button from `lg`. Closes on Escape and on a press outside.
 */
export function Dropdown({
  label,
  summary,
  icon,
  disabled = false,
  className,
  panelClassName,
  children,
}: {
  /** Accessible name of the control, e.g. "Budget". */
  label: string;
  /** What the closed button shows. */
  summary: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  className?: string;
  panelClassName?: string;
  children: React.ReactNode | ((close: () => void) => React.ReactNode);
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn('relative min-w-0', className)}>
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-[48px] w-full items-center gap-sm rounded-lg border border-outline-variant px-md text-left text-body-md text-on-surface disabled:text-on-surface-variant lg:h-full lg:rounded-none lg:border-0"
      >
        {icon}
        <span className="sr-only">{label}: </span>
        <span className="min-w-0 flex-1 truncate">{summary}</span>
        <ChevronDown
          className={cn('size-4 shrink-0 text-on-surface-variant', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>
      <div
        id={panelId}
        role="group"
        aria-label={label}
        hidden={!open}
        className={cn(
          'mt-xs rounded-lg border border-outline-variant bg-surface-container-lowest p-md lg:absolute lg:top-full lg:left-0 lg:z-40 lg:mt-sm lg:w-[20rem] lg:shadow-lg',
          panelClassName,
        )}
      >
        {typeof children === 'function' ? children(close) : children}
      </div>
    </div>
  );
}
