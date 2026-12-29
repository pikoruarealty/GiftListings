import { cn } from '@/lib/utils';

/** Native select: the best picker on phones, and accessible without extra work. */
export function SelectField({
  label,
  value,
  onChange,
  options,
  anyLabel,
  className,
  isLabelHidden = false,
}: {
  /** Where the name is already written beside or above the list. */
  isLabelHidden?: boolean;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  /** Adds an empty first choice, e.g. "No minimum". */
  anyLabel?: string;
  className?: string;
}) {
  return (
    <label className={cn('flex min-w-0 flex-col gap-xs text-label-lg', className)}>
      <span className={isLabelHidden ? 'sr-only' : 'text-on-surface'}>{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-[48px] w-full rounded-md border border-field bg-surface-container-lowest px-md text-body-md text-on-surface hover:border-on-surface"
      >
        {anyLabel ? <option value="">{anyLabel}</option> : null}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
