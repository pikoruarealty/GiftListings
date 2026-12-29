'use client';

import { useId, useState } from 'react';

/**
 * A figure with its unit in the box (₹, %, sq ft).
 */
export function AmountField({
  label,
  value,
  onChange,
  prefix,
  suffix,
  description,
  grouped = false,
  isLabelHidden = false,
}: {
  label: string;
  /** Plain digits, as typed: no commas. */
  value: string;
  onChange: (value: string) => void;
  prefix?: string;
  suffix?: string;
  description?: string;
  /** Show with Indian commas once the box is left, e.g. 1,00,00,000. */
  grouped?: boolean;
  /** Where the name is already written beside or above the box. */
  isLabelHidden?: boolean;
}) {
  const id = useId();
  const [typing, setTyping] = useState(false);
  const number = value.trim() && Number.isFinite(Number(value)) ? Number(value) : null;
  const shown =
    grouped && !typing && number != null
      ? number.toLocaleString('en-IN', { maximumFractionDigits: 2 })
      : value;

  // The unit is read with the name, so it says what to type.
  const unit = [prefix, suffix].filter(Boolean).join(' ');

  return (
    <div className="flex min-w-0 flex-col gap-xs">
      <label htmlFor={id} className={isLabelHidden ? 'sr-only' : 'text-label-lg text-on-surface'}>
        {label}
        {unit ? <span className="sr-only">, {unit}</span> : null}
      </label>
      {description ? <p className="text-label-md text-on-surface-variant">{description}</p> : null}
      {/* One box: a tap on the unit goes to the input too. */}
      <div
        onClick={(e) => e.currentTarget.querySelector('input')!.focus()}
        className="flex h-[48px] cursor-text items-center gap-sm rounded-md border border-field bg-surface-container-lowest px-md text-body-md hover:border-on-surface has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-primary"
      >
        {prefix ? (
          <span aria-hidden="true" className="shrink-0 text-on-surface-variant">
            {prefix}
          </span>
        ) : null}
        <input
          id={id}
          value={shown}
          // Commas would move the cursor while typing, so they go on when the box is left.
          onFocus={() => setTyping(true)}
          onBlur={() => setTyping(false)}
          onChange={(e) => onChange(e.target.value.replace(/[,\s₹]/g, ''))}
          inputMode="decimal"
          className="h-full w-full min-w-0 bg-transparent text-on-surface tabular-nums outline-none focus-visible:outline-none"
        />
        {suffix ? (
          <span aria-hidden="true" className="shrink-0 whitespace-nowrap text-on-surface-variant">
            {suffix}
          </span>
        ) : null}
      </div>
    </div>
  );
}
