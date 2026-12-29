import { Link } from '@/i18n/navigation';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/t';

/**
 * Sticky mobile header for screens without the tab bar: a back link and the page title.
 * Hidden from `lg`, where the desktop header and an in-page H1 take over.
 * The title here is presentational (aria-hidden): every page owns exactly ONE <h1>, which is
 * `sr-only lg:not-sr-only` when this header already shows the title on mobile.
 */
export function BackHeader({
  title,
  backHref,
  backLabel,
  actions,
  titleHidden = false,
  className,
}: {
  title: string;
  backHref: string;
  backLabel?: string;
  actions?: React.ReactNode;
  /** For pages whose <h1> is visible on phones: show the title only once that has scrolled away. */
  titleHidden?: boolean;
  className?: string;
}) {
  const t = useT();
  return (
    <header
      data-site-header
      className={cn(
        'sticky top-0 z-30 flex h-14 items-center gap-xs border-b border-outline-variant bg-surface-container-lowest px-sm lg:hidden',
        className,
      )}
    >
      <Link
        href={backHref}
        aria-label={backLabel ?? t('Back')}
        className="inline-flex size-[44px] shrink-0 items-center justify-center rounded-full text-on-surface hover:bg-surface-container-low"
      >
        <ArrowLeft className="size-5" aria-hidden="true" />
      </Link>
      <p
        aria-hidden="true"
        className={cn(
          'min-w-0 flex-1 truncate text-title-lg text-on-surface transition-opacity',
          titleHidden && 'opacity-0',
        )}
      >
        {title}
      </p>
      {actions ? <div className="flex shrink-0 items-center">{actions}</div> : null}
    </header>
  );
}
