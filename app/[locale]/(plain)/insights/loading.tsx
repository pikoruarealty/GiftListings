import { Skeleton } from '@/components/ui/skeleton';
import { useT } from '@/i18n/t';

/** Shaped like the page: the note, the two sides, then project rows. */
export default function Loading() {
  const t = useT();
  return (
    <div
      className="mx-auto w-full max-w-[1280px] px-5 pt-lg pb-16 lg:px-8 lg:pt-8 lg:pb-24"
      aria-busy="true"
      aria-label={t('Loading insights')}
    >
      <Skeleton className="mb-sm h-5 w-full max-w-[30rem]" />
      <Skeleton className="mb-lg h-4 w-full max-w-[36rem]" />
      <Skeleton className="mb-2xl h-[48px] w-full max-w-[24rem]" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="border-t border-outline-variant py-lg">
          <Skeleton className="mb-sm h-6 w-48" />
          <Skeleton className="h-4 w-full max-w-[20rem]" />
        </div>
      ))}
    </div>
  );
}
