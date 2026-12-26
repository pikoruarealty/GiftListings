import { buttonVariants, type ButtonProps } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { viewHref, type FileWant } from './open-file';
import type { LeadProject } from './lead-record';
import { useT } from '@/i18n/t';
import { useLocale } from 'next-intl';
import { localePath, type Locale } from '@/i18n/routing';

/** The one button behind every gated file: it opens the file's own page in a new tab. */
export function ViewFileLink({
  project,
  want,
  variant,
  size,
  fullWidth,
  className,
  children,
}: Pick<ButtonProps, 'variant' | 'size' | 'fullWidth' | 'className' | 'children'> & {
  project: LeadProject;
  want: FileWant;
}) {
  const t = useT();
  const locale = useLocale() as Locale;
  return (
    <a
      href={localePath(locale, viewHref(project.slug, want))}
      target="_blank"
      rel="noopener"
      className={cn(buttonVariants({ variant, size, fullWidth }), className)}
    >
      {children}
      <span className="sr-only"> ({t('opens in a new tab')})</span>
    </a>
  );
}
