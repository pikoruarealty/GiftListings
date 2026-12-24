'use client';

import { useState } from 'react';
import Image from 'next/image';
import { FALLBACK_IMAGE } from '@/components/ui/project-image';
import { cn } from '@/lib/utils';
import type { MediaItem } from '@/data/types';

/**
 * Fills its (positioned, fixed-size) parent. When `media` changes, the new photo fades in over
 * the previous one once it has loaded, so there is never a flash of empty box.
 */
export function FadeImage({
  media,
  sizes,
  priority = false,
}: {
  media: MediaItem;
  sizes: string;
  priority?: boolean;
}) {
  const [layers, setLayers] = useState<MediaItem[]>([media]);
  const top = layers[layers.length - 1];
  if (top.id !== media.id) setLayers([top, media]);

  return layers.map((layer, i) => (
    <Layer key={layer.id} media={layer} sizes={sizes} priority={priority} fades={i > 0} />
  ));
}

function Layer({
  media,
  sizes,
  priority,
  fades,
}: {
  media: MediaItem;
  sizes: string;
  priority: boolean;
  fades: boolean;
}) {
  const [ready, setReady] = useState(!fades);
  return (
    <Image
      src={media.url ?? FALLBACK_IMAGE}
      alt={media.altText}
      fill
      sizes={sizes}
      loading={priority ? 'eager' : undefined}
      fetchPriority={priority ? 'high' : undefined}
      onLoad={() => setReady(true)}
      className={cn(
        'object-cover transition-opacity duration-500',
        ready ? 'opacity-100' : 'opacity-0',
      )}
    />
  );
}
