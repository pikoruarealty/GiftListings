'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * A field-like button that opens a panel of choices. On phones the panel is as wide as the row
 * the button sits in (its nearest positioned parent); from `lg` it hangs from the button. Closes on Escape and on a press outside.
 */
export function Dropdown({
  label,
  summary,
  icon,
  bare = false,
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
  /** Inside a bar that has the frame: no edge of its own. */
  bare?: boolean;
  disabled?: boolean;
  className?: string;
  panelClassName?: string;
  children: React.ReactNode | ((close: () => void) => React.ReactNode);
}) {
  const [open, setOpen] = useState(false);
  const leaving = useRef<number | undefined>(undefined);
  const rootRef = useRef<HTMLDivElement>(null);
  // State, not a ref: close() is handed to the children while rendering.
  const [button, setButton] = useState<HTMLButtonElement | null>(null);
  const panelId = useId();
  const close = () => {
    setOpen(false);
    button?.focus();
  };

  useEffect(() => () => window.clearTimeout(leaving.current), []);

  /** A mouse opens it by pointing. Touch and keyboard still use the button. */
  const hover = (e: React.PointerEvent, over: boolean) => {
    if (e.pointerType !== 'mouse' || disabled) return;
    window.clearTimeout(leaving.current);
    if (over) {
      setOpen(true);
      return;
    }
    // A moment's grace to cross the gap to the panel. An open list keeps it open.
    leaving.current = window.setTimeout(() => {
      const active = document.activeElement;
      if (active?.tagName === 'SELECT' && rootRef.current?.contains(active)) return;
      setOpen(false);
    }, 180);
  };

  useEffect(() => {
    if (!open) return;
    // On click, not on press, so the press that closes it still reaches what was pressed.
    const onOutside = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      button?.focus();
    };
    document.addEventListener('click', onOutside, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onOutside, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, button]);

  return (
    <div
      ref={rootRef}
      onPointerEnter={(e) => hover(e, true)}
      onPointerLeave={(e) => hover(e, false)}
      className={cn('min-w-0 lg:relative', className)}
    >
      <button
        ref={setButton}
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-controls={panelId}
        // Pointing has already opened it for a mouse, so its click must not close it.
        onClick={(e) => {
          const mouse = (e.nativeEvent as PointerEvent).pointerType === 'mouse';
          setOpen((v) => (mouse ? true : !v));
        }}
        className={cn(
          'flex w-full items-center gap-sm text-left text-body-md text-on-surface disabled:text-on-surface-variant',
          bare
            ? 'min-h-[56px] rounded-md px-lg hover:bg-surface-container-low focus-visible:outline-offset-[-2px] aria-expanded:bg-surface-container-low max-lg:gap-xs max-lg:px-md'
            : 'min-h-[52px] rounded-md border border-field bg-surface-container-lowest px-md hover:border-on-surface aria-expanded:border-primary',
        )}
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
          'absolute inset-x-0 top-full z-40 mt-sm rounded-lg border border-outline-variant bg-surface-container-lowest p-lg shadow-raised lg:right-auto lg:w-[22rem]',
          panelClassName,
        )}
      >
        {typeof children === 'function' ? children(close) : children}
      </div>
    </div>
  );
}
