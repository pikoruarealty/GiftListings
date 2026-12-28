import { cn } from '@/lib/utils';

const tones = {
  neutral: 'bg-surface-container-low text-on-surface-variant',
  primary: 'bg-primary-container text-on-primary-container',
  positive: 'bg-positive-container text-on-positive-container',
  caution: 'bg-caution-container text-on-caution-container',
  /** On top of photos. */
  overlay: 'rounded-full bg-surface-container-lowest px-md text-on-surface',
} as const;

export type BadgeTone = keyof typeof tones;

export function Badge({
  tone = 'neutral',
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-sm px-sm py-[2px] text-label-md whitespace-nowrap',
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
