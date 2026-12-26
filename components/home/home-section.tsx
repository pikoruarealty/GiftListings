import { ChevronRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/t';

/** A full-width home section: title row, then content. Rows scroll sideways on mobile. */
export function HomeSection({
  title,
  href,
  hrefLabel,
  hrefDesktopOnly = false,
  tone = 'white',
  badge,
  padContent = false,
  children,
}: {
  title: string;
  href?: string;
  hrefLabel?: string;
  hrefDesktopOnly?: boolean;
  tone?: 'white' | 'tint' | 'warm';
  badge?: React.ReactNode;
  /** True when children do not pad themselves horizontally. */
  padContent?: boolean;
  children: React.ReactNode;
}) {
  const t = useT();
  const bg =
    tone === 'tint'
      ? 'bg-primary-tint'
      : tone === 'warm'
        ? 'bg-warm-band'
        : 'bg-surface-container-lowest';
  return (
    <section className={cn(bg, 'py-2xl lg:py-16')}>
      <div className="mx-auto max-w-[1280px]">
        <div className="mb-lg flex items-center justify-between gap-md px-5 lg:mb-8 lg:px-8">
          <h2 className="text-headline-md text-on-surface lg:text-[28px] lg:leading-[36px]">
            {title}
          </h2>
          {badge}
          {href ? (
            <Link
              href={href}
              className={cn(
                '-mr-sm inline-flex min-h-[44px] items-center rounded-md px-sm text-label-lg text-primary hover:underline',
                hrefDesktopOnly && 'hidden lg:inline-flex',
              )}
            >
              {hrefLabel ?? t('View all')}
              <ChevronRight className="size-4" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
        <div className={cn(padContent && 'px-5 lg:px-8')}>{children}</div>
      </div>
    </section>
  );
}

/** Sideways-scrolling row on mobile, grid from `lg`. */
export function ScrollRow({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'relative no-scrollbar flex items-stretch gap-lg overflow-x-auto px-5 py-xs lg:grid lg:gap-6 lg:overflow-visible lg:px-8',
        className,
      )}
    >
      {children}
    </div>
  );
}
