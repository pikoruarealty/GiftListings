import { ClipboardList } from 'lucide-react';
import { buttonVariants, LinkButton } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import { useT } from '@/i18n/t';
import { cn } from '@/lib/utils';

/** The way in to the requirements page, for what a search bar cannot hold. */
export function RequirementsLink({ className }: { className?: string }) {
  const t = useT();
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-sm', className)}>
      <p className="text-body-md text-on-surface">
        {t('Need a large office or something specific?')}
      </p>
      <LinkButton href="/requirements" variant="secondary">
        <ClipboardList className="size-4" aria-hidden="true" />
        {t('Set requirements')}
      </LinkButton>
    </div>
  );
}

/**
 * The same way in, small, centred above the Home search. It lies on the photo, so its white is
 * see-through and lets the picture show. It opens in a new tab (user, 2026-12-30).
 */
export function RequirementsHeroLink({ className }: { className?: string }) {
  const t = useT();
  return (
    <div className={cn('flex justify-center', className)}>
      <Link
        href="/requirements"
        target="_blank"
        rel="noopener"
        className={cn(
          buttonVariants({ variant: 'inverse', size: 'lg' }),
          'max-lg:w-full lg:min-h-[56px] lg:px-10',
          'bg-white/65 backdrop-blur-sm hover:bg-white/90',
        )}
      >
        <ClipboardList className="size-5" aria-hidden="true" />
        {t('Got specific office needs? Tell us')}
        <span className="sr-only"> ({t('opens in a new tab')})</span>
      </Link>
    </div>
  );
}
