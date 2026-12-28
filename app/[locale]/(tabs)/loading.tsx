import { Skeleton, ProjectCardSkeleton } from '@/components/ui/skeleton';

export default function Loading() {
  return (
    <div
      className="mx-auto flex w-full max-w-[1280px] flex-col gap-lg px-5 pt-lg pb-16 lg:px-8 lg:pt-8 lg:pb-24"
      aria-busy="true"
    >
      <Skeleton className="h-8 w-2/3" />
      <ProjectCardSkeleton />
      <ProjectCardSkeleton />
    </div>
  );
}
