import { Link } from '@/i18n/navigation';
import { useT } from '@/i18n/t';
import { cn } from '@/lib/utils';

/** A screen's own short disclaimer, with the way to the whole one. */
export function DisclaimerLine({
  text,
  newTab = false,
  className = 'text-body-sm',
}: {
  /** Already in the visitor's language. */
  text: string;
  /** Where leaving the page would lose what the visitor typed. */
  newTab?: boolean;
  /** The size of the writing, and spacing. */
  className?: string;
}) {
  const t = useT();
  return (
    <p className={cn('max-w-[70ch] text-on-surface-variant', className)}>
      {text}{' '}
      <Link
        href="/legal/disclaimer"
        target={newTab ? '_blank' : undefined}
        className="text-primary underline underline-offset-4 hover:text-primary-hover"
      >
        {t('Disclaimer')}
        {newTab ? <span className="sr-only"> ({t('opens in a new tab')})</span> : null}
      </Link>
    </p>
  );
}
