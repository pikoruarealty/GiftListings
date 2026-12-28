import { Link } from '@/i18n/navigation';
import { List } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const tones = {
  plain: 'bg-surface',
  white: 'bg-surface-container-lowest',
  warm: 'bg-warm-band',
  tint: 'bg-primary-tint',
} as const;

/**
 * Full-width band that gives a section its background. Content is constrained to the
 * page width on desktop; on mobile it is edge to edge with 16px side padding.
 */
export function SectionBand({
  tone = 'plain',
  className,
  innerClassName,
  children,
  ...props
}: React.HTMLAttributes<HTMLElement> & { tone?: keyof typeof tones; innerClassName?: string }) {
  return (
    <section className={cn(tones[tone], className)} {...props}>
      <div
        className={cn(
          'mx-auto flex w-full max-w-[1280px] flex-col gap-xl px-5 py-12 lg:gap-8 lg:px-8 lg:py-16',
          innerClassName,
        )}
      >
        {children}
      </div>
    </section>
  );
}

export function SectionHeading({
  title,
  description,
  href,
  actionLabel = 'See all',
  as: Heading = 'h2',
  className,
}: {
  title: string;
  description?: string;
  href?: string;
  actionLabel?: string;
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
}) {
  return (
    <div className={cn('flex items-center justify-between gap-lg', className)}>
      <div className="min-w-0">
        <Heading className="text-headline-md text-on-surface">{title}</Heading>
        {description ? (
          <p className="mt-sm text-body-md text-on-surface-variant">{description}</p>
        ) : null}
      </div>
      {href ? (
        <Link href={href} className={cn(buttonVariants({ variant: 'secondary' }))}>
          <List className="size-4" aria-hidden="true" />
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}
