'use client';

import { cn } from '@/lib/utils';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

/** Two or three exclusive options (Residential / Commercial, sq ft / sq m). */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
  wrap = false,
}: {
  /** For long labels in a narrow form: they take two lines instead of pushing the page wide. */
  wrap?: boolean;
  label: string;
  options: SegmentedOption<T>[];
  /** Nothing is highlighted while there is no choice yet. */
  value: T | undefined;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('inline-flex rounded-md bg-surface-container p-[3px]', className)}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'min-h-[44px] flex-1 rounded-[6px] text-label-lg',
              wrap ? 'min-w-0 px-xs' : 'px-lg whitespace-nowrap',
              active
                ? 'bg-surface-container-lowest text-on-surface shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
