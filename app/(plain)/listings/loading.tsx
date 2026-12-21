import { ProjectCardSkeleton, Skeleton } from '@/components/ui/skeleton';

/** Shaped like the page: filter chips, count line, then cards. Fixed heights, so nothing jumps. */
export default function Loading() {
  return (
    <div
      className="mx-auto w-full max-w-[1280px] px-lg py-md lg:px-8 lg:py-6"
      aria-busy="true"
      aria-label="Loading projects"
    >
      <div className="flex gap-sm overflow-hidden">
        {[88, 120, 96, 110].map((w, i) => (
          <Skeleton key={i} className="h-10 shrink-0 rounded-full" style={{ width: w }} />
        ))}
      </div>
      <div className="mt-md flex items-center justify-between">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-11 w-36" />
      </div>
      <div className="mt-md grid gap-md lg:grid-cols-3 md:grid-cols-2">
        <ProjectCardSkeleton />
        <ProjectCardSkeleton />
        <ProjectCardSkeleton className="hidden md:block" />
      </div>
    </div>
  );
}
