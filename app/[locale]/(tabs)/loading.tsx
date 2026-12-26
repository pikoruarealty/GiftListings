import { Skeleton, ProjectCardSkeleton } from '@/components/ui/skeleton';

export default function Loading() {
  return (
    <div
      className="mx-auto flex w-full max-w-[1280px] flex-col gap-lg px-lg py-xl lg:px-8"
      aria-busy="true"
    >
      <Skeleton className="h-8 w-2/3" />
      <ProjectCardSkeleton />
      <ProjectCardSkeleton />
    </div>
  );
}
