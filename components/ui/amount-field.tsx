'use client';

import { useState } from 'react';
import { InputGroup, InputGroupText } from '@astryxdesign/core/InputGroup';
import { Slider } from '@astryxdesign/core/Slider';
import { TextInput } from '@astryxdesign/core/TextInput';
import './astryx-styles';

export interface SliderRange {
  min: number;
  max: number;
  step: number;
}

/**
 * A figure with its unit in the box (₹, %, sq ft), and a slider under it where the usual range
 * is known. The box has the last word: a figure beyond the slider's ends is kept.
 */
export function AmountField({
  label,
  value,
  onChange,
  prefix,
  suffix,
  description,
  slider,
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
  slider?: SliderRange;
  /** Show with Indian commas once the box is left, e.g. 1,00,00,000. */
  grouped?: boolean;
  /** For repeated rows, where the first row's label heads the column. */
  isLabelHidden?: boolean;
}) {
  const [typing, setTyping] = useState(false);
  const number = value.trim() && Number.isFinite(Number(value)) ? Number(value) : null;
  const shown =
    grouped && !typing && number != null
      ? number.toLocaleString('en-IN', { maximumFractionDigits: 2 })
      : value;

  return (
    <div className="site-field flex min-w-0 flex-col gap-sm">
      {/* Commas would move the cursor while typing, so they go on when the box is left. */}
      <div onFocus={() => setTyping(true)} onBlur={() => setTyping(false)}>
        <InputGroup label={label} isLabelHidden={isLabelHidden} description={description} size="lg">
          {prefix ? <InputGroupText>{prefix}</InputGroupText> : null}
          <TextInput
            // Read after the group's label by screen readers: the unit says what to type.
            label={prefix ?? suffix ?? label}
            isLabelHidden
            value={shown}
            onChange={(v) => onChange(v.replace(/[,\s₹]/g, ''))}
            inputMode="decimal"
            width="100%"
          />
          {suffix ? <InputGroupText>{suffix}</InputGroupText> : null}
        </InputGroup>
      </div>
      {slider ? (
        <Slider
          label={label}
          isLabelHidden
          min={slider.min}
          max={slider.max}
          step={slider.step}
          value={Math.min(slider.max, Math.max(slider.min, number ?? slider.min))}
          onChange={(v: number) => onChange(String(Math.round(v * 100) / 100))}
          valueDisplay="none"
          width="100%"
        />
      ) : null}
    </div>
  );
}
