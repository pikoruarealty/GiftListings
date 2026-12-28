'use client';

import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';
import { TextArea } from '@astryxdesign/core/TextArea';
import { TextInput } from '@astryxdesign/core/TextInput';
import './astryx-styles';

/**
 * Form fields. Thin wrappers over Astryx inputs so screens use one vocabulary and
 * Astryx stays an implementation detail. Every field has a visible label.
 */
export function TextField({
  label,
  value,
  onChange,
  error,
  description,
  type = 'text',
  autoComplete,
  isRequired,
  isOptional,
  name,
  placeholder,
  inputMode,
  isLabelHidden,
}: {
  /** For repeated rows, where the first row's label heads the column. */
  isLabelHidden?: boolean;
  inputMode?: 'text' | 'numeric' | 'decimal';
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  description?: string;
  type?: 'text' | 'email' | 'tel' | 'search';
  autoComplete?: string;
  isRequired?: boolean;
  isOptional?: boolean;
  name?: string;
  placeholder?: string;
}) {
  return (
    <div className="site-field">
      <TextInput
        label={label}
        isLabelHidden={isLabelHidden}
        value={value}
        onChange={(v) => onChange(v)}
        type={type}
        description={description}
        autoComplete={autoComplete}
        isRequired={isRequired}
        isOptional={isOptional}
        htmlName={name}
        placeholder={placeholder}
        inputMode={inputMode}
        width="100%"
        size="lg"
        status={error ? { type: 'error', message: error } : undefined}
      />
    </div>
  );
}

/** Single checkbox. Controlled: callers decide the initial value (consent starts unticked). */
export function CheckboxField({
  label,
  checked,
  onChange,
  description,
  error,
  name,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  description?: string;
  error?: string | null;
  name?: string;
}) {
  return (
    <CheckboxInput
      label={label}
      description={description}
      value={checked}
      onChange={(v) => onChange(v)}
      htmlName={name}
      status={error ? { type: 'error', message: error } : undefined}
    />
  );
}

export function TextAreaField({
  label,
  value,
  onChange,
  description,
  error,
  rows = 4,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  description?: string;
  error?: string | null;
  rows?: number;
}) {
  return (
    <div className="site-field">
      <TextArea
        label={label}
        description={description}
        rows={rows}
        value={value}
        onChange={(v) => onChange(v)}
        width="100%"
        status={error ? { type: 'error', message: error } : undefined}
      />
    </div>
  );
}
