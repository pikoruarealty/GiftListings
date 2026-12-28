import { cn } from '@/lib/utils';

/** Loading placeholder. Always give it the final size so nothing shifts when data arrives. */
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-md bg-surface-container motion-reduce:animate-none',
        className,
      )}
      {...props}
    />
  );
}

export function ProjectCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('flex flex-col gap-sm', className)}>
      <Skeleton className="aspect-[4/3] w-full rounded-lg" />
      <Skeleton className="mt-xs h-5 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  );
}
