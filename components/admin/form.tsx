'use client';

import { useActionState } from 'react';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/**
 * Admin forms: plain inputs that post to a server action, so they need no state of their own.
 * The public site's fields are controlled ones; these are for staff and many fields at once.
 */

const INPUT =
  'w-full rounded-md border border-outline bg-surface-container-lowest px-sm text-body-md text-on-surface';

export function Field({
  label,
  name,
  hint,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string; name: string; hint?: string }) {
  return (
    <label className={cn('flex min-w-0 flex-col gap-xs text-label-md', className)}>
      <span className="text-on-surface-variant">{label}</span>
      <input name={name} className={cn(INPUT, 'min-h-[44px]')} {...props} />
      {hint ? <span className="text-on-surface-variant">{hint}</span> : null}
    </label>
  );
}

export function Area({
  label,
  name,
  hint,
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  name: string;
  hint?: string;
}) {
  return (
    <label className={cn('flex min-w-0 flex-col gap-xs text-label-md', className)}>
      <span className="text-on-surface-variant">{label}</span>
      <textarea name={name} rows={4} className={cn(INPUT, 'py-sm')} {...props} />
      {hint ? <span className="text-on-surface-variant">{hint}</span> : null}
    </label>
  );
}

export function Pick({
  label,
  name,
  options,
  blank,
  className,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  name: string;
  options: readonly { value: string; label: string }[];
  blank?: string;
}) {
  return (
    <label className={cn('flex min-w-0 flex-col gap-xs text-label-md', className)}>
      <span className="text-on-surface-variant">{label}</span>
      <select name={name} className={cn(INPUT, 'min-h-[44px]')} {...props}>
        {blank !== undefined ? <option value="">{blank}</option> : null}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Tick({
  label,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="flex min-h-[44px] items-center gap-sm text-body-md text-on-surface">
      <input type="checkbox" className="size-4 accent-primary" {...props} />
      {label}
    </label>
  );
}

export type ActionState = { error: string | null; done?: string };

/** A form that shows what the server said and waits while it works. */
export function ActionForm({
  action,
  submit,
  children,
  className,
  variant = 'primary',
  icon,
}: {
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  submit: string;
  children?: React.ReactNode;
  className?: string;
  variant?: 'primary' | 'secondary' | 'tertiary';
  icon?: React.ReactNode;
}) {
  const [state, run, busy] = useActionState(action, { error: null });
  return (
    <form action={run} className={cn('flex flex-col gap-md', className)}>
      {children}
      {state.error ? (
        <p role="alert" className="text-body-sm text-danger">
          {state.error}
        </p>
      ) : null}
      {state.done ? (
        <p role="status" className="text-body-sm text-on-surface-variant">
          {state.done}
        </p>
      ) : null}
      <Button type="submit" variant={variant} disabled={busy} className="self-start">
        {icon ?? <Check className="size-4" aria-hidden="true" />}
        {submit}
      </Button>
    </form>
  );
}
