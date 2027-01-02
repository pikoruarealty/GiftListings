import { getAdRepository } from '@/data';
import { cn } from '@/lib/utils';
import { AdBanner } from './ad-banner';

/**
 * A news, events or article page: its content, and the banner at its side, kept in view. Never
 * between items; on narrow screens it comes after the content. Server only.
 */
export async function WithSideAd({
  contentClassName,
  children,
}: {
  /** The widest the content runs, where it differs from a list's. */
  contentClassName?: string;
  children: React.ReactNode;
}) {
  const advert = await getAdRepository().forPlace('news');
  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-lg px-5 pt-lg pb-16 lg:flex-row lg:gap-8 lg:px-8 lg:pt-6 lg:pb-24">
      <div className={cn('flex max-w-[896px] min-w-0 flex-1 flex-col gap-lg', contentClassName)}>
        {children}
      </div>
      {advert ? (
        <div className="max-w-[896px] lg:w-[280px] lg:shrink-0 xl:w-[360px]">
          <AdBanner advert={advert} className="lg:sticky lg:top-[112px]" />
        </div>
      ) : null}
    </div>
  );
}
