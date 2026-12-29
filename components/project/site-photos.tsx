'use client';

/** Site photos of a construction update, opening full screen. */
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useState } from 'react';
import { useT } from '@/i18n/t';
import type { UpdatePhoto } from '@/data/types';

// Loads the first time a photo is opened.
const PhotoViewer = dynamic(() => import('@/components/ui/photo-viewer'), { ssr: false });

export function SitePhotos({ photos, caption }: { photos: UpdatePhoto[]; caption: string }) {
  const t = useT();
  const [at, setAt] = useState<number | null>(null);
  return (
    <>
      <ul className="grid grid-cols-2 gap-sm sm:grid-cols-3">
        {photos.map((photo, i) => (
          <li key={photo.url}>
            <button
              type="button"
              onClick={() => setAt(i)}
              aria-label={t('Open photo {number}', { number: i + 1 })}
              className="relative block aspect-[4/3] w-full overflow-hidden rounded-md bg-surface-container"
            >
              <Image
                src={photo.url}
                alt={photo.caption ?? caption}
                fill
                sizes="(min-width: 640px) 260px, 45vw"
                className="object-cover"
              />
            </button>
          </li>
        ))}
      </ul>
      {at !== null ? (
        <PhotoViewer
          images={photos.map((p) => ({
            src: p.url,
            alt: p.caption ?? caption,
            caption: p.caption ?? caption,
          }))}
          startAt={at}
          onClose={() => setAt(null)}
        />
      ) : null}
    </>
  );
}
