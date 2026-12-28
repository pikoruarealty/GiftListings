import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import type { Mode } from '@/data/types';
import { useT } from '@/i18n/t';

/** Residential or Commercial, as links so the choice lives in the address. */
export function ModeTabs({
  mode,
  hrefFor,
  className,
}: {
  mode: Mode;
  hrefFor: (mode: Mode) => string;
  className?: string;
}) {
  const t = useT();
  return (
    <div
      role="group"
      aria-label={t('Property type')}
      className={cn('flex gap-xl border-b border-outline-variant', className)}
    >
      {(['residential', 'commercial'] as const).map((m) => (
        <Link
          key={m}
          href={hrefFor(m)}
          replace
          scroll={false}
          aria-current={mode === m ? 'true' : undefined}
          className={cn(
            '-mb-px inline-flex min-h-[48px] items-center border-b-[3px] text-title-lg',
            mode === m
              ? 'border-primary text-on-surface'
              : 'border-transparent text-on-surface-variant hover:text-on-surface',
          )}
        >
          {t(m === 'residential' ? 'Residential' : 'Commercial')}
        </Link>
      ))}
    </div>
  );
}
