import { cn } from '@/lib/utils';

/**
 * The page column. A phone-width column centred on tablets, full width from `lg`.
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
    <div className="min-h-dvh bg-surface-container-low lg:bg-surface">
      <div
        className={cn(
          'relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-surface sm:border-x sm:border-outline-variant lg:max-w-none lg:border-x-0',
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}
