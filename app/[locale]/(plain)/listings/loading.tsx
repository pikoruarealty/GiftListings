import { ProjectCardSkeleton, Skeleton } from '@/components/ui/skeleton';
import { useT } from '@/i18n/t';

/** Shaped like the page: the toolbar, then cards. Fixed heights, so nothing jumps. */
export default function Loading() {
  const t = useT();
  return (
    <div
      className="mx-auto w-full max-w-[1280px] px-lg py-md lg:px-8 lg:py-6"
      aria-busy="true"
      aria-label={t('Loading projects')}
    >
      <Skeleton className="mb-md h-[50px] w-full" />
      <div className="flex items-center justify-between border-b border-outline-variant pb-sm">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-11 w-56" />
      </div>
      <div className="mt-md grid gap-md md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <ProjectCardSkeleton />
        <ProjectCardSkeleton />
        <ProjectCardSkeleton className="hidden md:block" />
      </div>
    </div>
  );
}
