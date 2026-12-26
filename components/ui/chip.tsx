import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';

/**
 * Filter chip. Visually 40px, with the hit area extended to 44px so rows of chips
 * stay compact but remain easy to tap.
 */
const base =
  'relative inline-flex min-h-[40px] shrink-0 items-center gap-xs whitespace-nowrap rounded-full border px-md text-label-lg font-medium after:absolute after:-inset-y-[2px] after:inset-x-0 after:content-[""]';
const on = 'border-primary bg-primary-container text-on-primary-container';
const off =
  'border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary';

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
