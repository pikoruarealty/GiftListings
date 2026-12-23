'use client';

import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';
import { TextInput } from '@astryxdesign/core/TextInput';
import './astryx-styles';
import { isValidIndianMobile } from '@/lib/format';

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
}: {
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
    <TextInput
      label={label}
      value={value}
      onChange={(v) => onChange(v)}
      type={type}
      description={description}
      autoComplete={autoComplete}
      isRequired={isRequired}
      isOptional={isOptional}
      htmlName={name}
      placeholder={placeholder}
      width="100%"
      size="lg"
      status={error ? { type: 'error', message: error } : undefined}
    />
  );
}

/** Indian mobile: digits only, 10 of them. The +91 is implied and shown in the label. */
export function PhoneField({
  value,
  onChange,
  error,
  label = 'Mobile number (+91)',
}: {
  value: string;
  onChange: (digits: string) => void;
  error?: string | null;
  label?: string;
}) {
  return (
    <TextInput
      label={label}
      value={value}
      onChange={(v) => onChange(v.replace(/\D/g, '').slice(0, 10))}
      type="tel"
      inputMode="numeric"
      autoComplete="tel-national"
      enterKeyHint="next"
      placeholder="10-digit mobile number"
      isRequired
      htmlName="phone"
      width="100%"
      size="lg"
      status={error ? { type: 'error', message: error } : undefined}
    />
  );
}

export function phoneError(digits: string, touched: boolean): string | null {
  if (!touched || digits.length === 0) return null;
  return isValidIndianMobile(digits) ? null : 'Enter a valid 10-digit mobile number';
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
