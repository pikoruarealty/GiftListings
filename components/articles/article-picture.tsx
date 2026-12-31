import Image from 'next/image';
import type { ArticleImage } from '@/data/types';
import { cn } from '@/lib/utils';

/** The article's picture in a fixed box. Our own copy, never linked from another site. */
export function ArticlePicture({
  image,
  sizes,
  priority = false,
  className,
}: {
  image: ArticleImage;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn('relative aspect-[16/9] overflow-hidden bg-surface-container', className)}
    >
      <Image
        src={image.url}
        alt={image.alt}
        fill
        sizes={sizes}
        loading={priority ? 'eager' : undefined}
        fetchPriority={priority ? 'high' : undefined}
        className="object-cover"
      />
    </div>
  );
}
