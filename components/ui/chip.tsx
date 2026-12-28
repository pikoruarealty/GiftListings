import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';

/**
 * Filter chip. As tall as a button, so the two line up when they share a row.
 */
const base =
  'relative inline-flex min-h-[44px] shrink-0 items-center gap-xs whitespace-nowrap rounded-full border px-lg text-label-lg font-medium';
const on = 'border-on-surface bg-on-surface text-surface';
const off = 'border-control bg-surface-container-lowest text-on-surface hover:border-on-surface';

export interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
}

/** Toggle chip. Announces its state with aria-pressed. */
export function Chip({ selected = false, className, type = 'button', ...props }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(base, selected ? on : off, className)}
      {...props}
    />
  );
}

export interface ChipLinkProps extends Omit<React.ComponentProps<typeof Link>, 'className'> {
  selected?: boolean;
  className?: string;
}

/** Chip that navigates (a filter expressed in the URL). */
export function ChipLink({ selected = false, className, ...props }: ChipLinkProps) {
  return (
    <Link
      aria-current={selected ? 'true' : undefined}
      className={cn(base, selected ? on : off, className)}
      {...props}
    />
  );
}

/** Horizontal row of chips that scrolls on mobile and wraps on desktop. */
export function ChipRow({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'relative -mx-lg no-scrollbar flex gap-sm overflow-x-auto px-lg py-xs lg:mx-0 lg:flex-wrap lg:px-0',
        className,
      )}
      {...props}
    />
  );
}
