// MOCK-DATA: stand-in artwork for a missing photo.
import Image from 'next/image';
import { cn } from '@/lib/utils';
import type { MediaItem } from '@/data/types';
import { useT } from '@/i18n/t';

export const FALLBACK_IMAGE = '/placeholders/project-fallback.svg';

/**
 * The only way project images are rendered. Reserves its box with a fixed aspect ratio
 * (no layout shift), lazy-loads unless `priority`, and never hot-links: URLs come from
 * the data layer and are local or explicitly allow-listed in next.config.ts.
 */
export function ProjectImage({
  media,
  alt,
  ratio = '3 / 2',
  fill = false,
  sizes,
  priority = false,
  showImpressionLabel = false,
  className,
  imageClassName,
}: {
  media: Pick<MediaItem, 'url' | 'altText' | 'isArtistImpression'> | null;
  /** Used when `media` is missing. */
  alt: string;
  /** Fixed aspect ratio box (default). Ignored when `fill`. */
  ratio?: string;
  /** Fill a parent that already has a size (hero banners). */
  fill?: boolean;
  sizes: string;
  priority?: boolean;
  showImpressionLabel?: boolean;
  className?: string;
  imageClassName?: string;
}) {
  const t = useT();
  const src = media?.url ?? FALLBACK_IMAGE;
  return (
    <div
      className={cn(
        'overflow-hidden bg-surface-container-low',
        fill ? 'absolute inset-0' : 'relative',
        className,
      )}
      style={fill ? undefined : { aspectRatio: ratio }}
    >
      <Image
        src={src}
        alt={media?.altText ?? alt}
        fill
        sizes={sizes}
        loading={priority ? 'eager' : undefined}
        fetchPriority={priority ? 'high' : undefined}
        className={cn('object-cover', imageClassName)}
      />
      {showImpressionLabel && media?.isArtistImpression ? (
        <span className="absolute bottom-sm left-sm rounded-sm bg-scrim/70 px-sm py-[2px] text-label-sm text-white">
          {t('Artist impression')}
        </span>
      ) : null}
    </div>
  );
}
