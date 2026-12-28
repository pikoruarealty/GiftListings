import { Link } from '@/i18n/navigation';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

/**
 * Three weights: filled cobalt for the one main action, a grey outline for the rest, plain
 * cobalt text for the least of them. 44px minimum tap target on every size.
 */
export const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-sm whitespace-nowrap rounded-md select-none disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-on-primary hover:bg-primary-hover',
        secondary:
          'border border-control bg-surface-container-lowest text-on-surface hover:border-on-surface',
        tertiary: 'text-primary hover:bg-primary-tint',
        inverse: 'bg-surface-container-lowest text-indigo hover:bg-primary-tint',
      },
      size: {
        md: 'min-h-[44px] px-lg text-label-lg',
        lg: 'min-h-[52px] px-xl text-label-lg',
        icon: 'size-[44px] p-0',
      },
      fullWidth: { true: 'w-full', false: '' },
    },
    defaultVariants: { variant: 'primary', size: 'md', fullWidth: false },
  },
);

type ButtonStyleProps = VariantProps<typeof buttonVariants>;

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, ButtonStyleProps {}

export function Button({
  className,
  variant,
  size,
  fullWidth,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size, fullWidth }), className)}
      {...props}
    />
  );
}

export interface LinkButtonProps
  extends Omit<React.ComponentProps<typeof Link>, 'className'>, ButtonStyleProps {
  className?: string;
}

/** A link that looks like a button. Use for navigation (including tel: and wa.me). */
export function LinkButton({ className, variant, size, fullWidth, ...props }: LinkButtonProps) {
  return (
    <Link className={cn(buttonVariants({ variant, size, fullWidth }), className)} {...props} />
  );
}
