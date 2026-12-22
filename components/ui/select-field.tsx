import { cn } from '@/lib/utils';

/** Native select: the best picker on phones, and accessible without extra work. */
export function SelectField({
  label,
  value,
  onChange,
  options,
  anyLabel,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  /** Adds an empty first choice, e.g. "No minimum". */
  anyLabel?: string;
  className?: string;
}) {
  return (
    <label className={cn('flex min-w-0 flex-col gap-xs text-label-md', className)}>
      <span className="text-on-surface-variant">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-[44px] w-full rounded-md border border-outline-variant bg-surface-container-lowest px-sm text-body-md text-on-surface"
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
