import { Skeleton } from '@/components/ui/skeleton';

export default function Loading() {
  return (
    <div
      className="mx-auto flex w-full max-w-[1280px] flex-col gap-md px-5 pt-lg pb-16 *:max-w-[896px] lg:px-8 lg:pt-8 lg:pb-24"
      aria-busy="true"
    >
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}
