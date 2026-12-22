import Link from 'next/link';

/**
 * Every link to a project or its gallery goes through here: it opens in a new tab so the
 * visitor never loses the page they were browsing. Search and filters stay in the same tab.
 */
export function ProjectLink({
  slug,
  path = '',
  children,
  ...props
}: Omit<React.ComponentProps<typeof Link>, 'href' | 'target' | 'rel'> & {
  slug: string;
  /** e.g. "/gallery" or "/gallery?photo=2". */
  path?: string;
}) {
  return (
    <Link href={`/projects/${slug}${path}`} target="_blank" rel="noopener" {...props}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </Link>
  );
}
