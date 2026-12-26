import { Link } from '@/i18n/navigation';
import type { Mode } from '@/data/types';
import { useT } from '@/i18n/t';

/**
 * Every link to a project or its gallery goes through here: it opens in a new tab so the
 * visitor never loses the page they were browsing. Search and filters stay in the same tab.
 */
export function ProjectLink({
  slug,
  path = '',
  mode,
  children,
  ...props
}: Omit<React.ComponentProps<typeof Link>, 'href' | 'target' | 'rel'> & {
  slug: string;
  /** e.g. "/gallery" or "/gallery?photo=2". */
  path?: string;
  /** Pass the list's mode: a mixed-use project page shows SEZ/DTA only when it came from Commercial. */
  mode?: Mode;
}) {
  const t = useT();
  const query = mode === 'commercial' ? `${path.includes('?') ? '&' : '?'}mode=commercial` : '';
  return (
    <Link href={`/projects/${slug}${path}${query}`} target="_blank" rel="noopener" {...props}>
      {children}
      <span className="sr-only"> ({t('opens in a new tab')})</span>
    </Link>
  );
}
