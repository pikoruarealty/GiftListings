import { buttonVariants, type ButtonProps } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { viewHref, type FileWant } from './open-file';
import type { LeadProject } from './lead-record';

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
  return (
    <a
      href={viewHref(project.slug, want)}
      target="_blank"
      rel="noopener"
      className={cn(buttonVariants({ variant, size, fullWidth }), className)}
    >
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
