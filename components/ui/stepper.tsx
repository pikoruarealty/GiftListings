'use client';

import { useId } from 'react';
import { Minus, Plus } from 'lucide-react';
import { useT } from '@/i18n/t';
import { Button } from './button';

/** A small whole number, such as months: one tap either way, or typed. */
export function Stepper({
  label,
  value,
  onChange,
  min,
  max,
  suffix,
  isLabelHidden = false,
}: {
  /** Where the name is already written beside it. */
  isLabelHidden?: boolean;
  label: string;
  value: string;
  onChange: (value: string) => void;
  min: number;
  max: number;
  suffix?: string;
}) {
  const t = useT();
  const id = useId();
  const number = Number(value) || 0;
  const step = (by: number) => onChange(String(Math.min(max, Math.max(min, number + by))));

  return (
    <div className="flex min-w-0 items-center justify-between gap-md">
      <label
        htmlFor={id}
        className={isLabelHidden ? 'sr-only' : 'min-w-0 text-label-lg text-on-surface'}
      >
        {label}
        {suffix ? (
          <span className="block text-body-sm font-normal text-on-surface-variant">{suffix}</span>
        ) : null}
      </label>
      <div className="flex shrink-0 items-center gap-xs">
        <Button
          variant="secondary"
          size="icon"
          aria-label={t('Decrease {name}', { name: label })}
          disabled={number <= min}
          onClick={() => step(-1)}
        >
          <Minus className="size-4" aria-hidden="true" />
        </Button>
        <input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 3))}
          inputMode="numeric"
          className="h-[44px] w-[64px] rounded-md border border-field bg-surface-container-lowest text-center text-body-md text-on-surface tabular-nums hover:border-on-surface"
        />
        <Button
          variant="secondary"
          size="icon"
          aria-label={t('Increase {name}', { name: label })}
          disabled={number >= max}
          onClick={() => step(1)}
        >
          <Plus className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
