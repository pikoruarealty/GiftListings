import { Building2 } from 'lucide-react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import type { MediaItem } from '@/data/types';
import { useT } from '@/i18n/t';

/** What a project without photos shows in their place: said plainly, never stand-in art. */
export function NoPhoto({ small = false }: { small?: boolean }) {
  const t = useT();
  return (
    <span className="absolute inset-0 flex flex-col items-center justify-center gap-sm text-on-surface-variant">
      <Building2 className={small ? 'size-6' : 'size-8'} strokeWidth={1.4} aria-hidden="true" />
      <span className={small ? 'sr-only' : 'text-label-md'}>{t('No photos yet')}</span>
    </span>
  );
}

/**
 * The only way project images are rendered. Reserves its box with a fixed aspect ratio
 * (no layout shift), lazy-loads unless `priority`, and never hot-links: URLs come from
 * the data layer and are local or explicitly allow-listed in next.config.ts.
 */
export function ProjectImage({
  media,
  alt,
  ratio = '4 / 3',
  fill = false,
  sizes,
  priority = false,
  showImpressionLabel = false,
  small = false,
  className,
  imageClassName,
}: {
  media: Pick<MediaItem, 'url' | 'altText' | 'isArtistImpression'> | null;
  /** Used when the picture has no description of its own. */
  alt: string;
  /** Fixed aspect ratio box (default). Ignored when `fill`. */
  ratio?: string;
  /** Fill a parent that already has a size. */
  fill?: boolean;
  sizes: string;
  priority?: boolean;
  showImpressionLabel?: boolean;
  /** A thumbnail: a missing photo is an icon only. */
  small?: boolean;
  className?: string;
  imageClassName?: string;
}) {
  const t = useT();
  return (
    <div
      className={cn(
        'overflow-hidden bg-surface-container',
        fill ? 'absolute inset-0' : 'relative',
        className,
      )}
      style={fill ? undefined : { aspectRatio: ratio }}
    >
      {media?.url ? (
        <Image
          src={media.url}
          alt={media.altText ?? alt}
          fill
          sizes={sizes}
          loading={priority ? 'eager' : undefined}
          fetchPriority={priority ? 'high' : undefined}
          className={cn('object-cover', imageClassName)}
        />
      ) : (
        <NoPhoto small={small} />
      )}
      {showImpressionLabel && media?.isArtistImpression ? (
        <span className="absolute right-sm bottom-sm rounded-sm bg-scrim/60 px-sm py-[2px] text-label-sm text-white">
          {t('Artist impression')}
        </span>
      ) : null}
    </div>
  );
}
