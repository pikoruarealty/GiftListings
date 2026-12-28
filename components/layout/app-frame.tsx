import { cn } from '@/lib/utils';

/**
 * The page column, as wide as the screen: each section caps and centres its own content.
 * Every screen sits in one of these (via the route-group layouts).
 */
export function AppFrame({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('relative flex min-h-dvh w-full flex-col bg-surface', className)}>
      {children}
    </div>
  );
}
