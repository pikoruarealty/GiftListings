import { ProjectCardSkeleton, Skeleton } from '@/components/ui/skeleton';
import { useT } from '@/i18n/t';

/** Shaped like the page: the toolbar, then cards. Fixed heights, so nothing jumps. */
export default function Loading() {
  const t = useT();
  return (
    <div
      className="mx-auto w-full max-w-[1280px] px-5 pt-lg pb-16 lg:px-8 lg:pt-8 lg:pb-24"
      aria-busy="true"
      aria-label={t('Loading projects')}
    >
      <Skeleton className="mb-md h-[50px] w-full" />
      <div className="flex items-center justify-between border-b border-outline-variant pb-sm">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-11 w-56" />
      </div>
      <div className="mt-md grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        <ProjectCardSkeleton />
        <ProjectCardSkeleton />
        <ProjectCardSkeleton className="hidden lg:flex" />
        <ProjectCardSkeleton className="hidden lg:flex" />
      </div>
    </div>
  );
}
