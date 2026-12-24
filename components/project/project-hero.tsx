'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, Images } from 'lucide-react';
import { ProjectImage } from '@/components/ui/project-image';
import { ProjectLink } from '@/components/ui/project-link';
import { cn } from '@/lib/utils';
import type { MediaItem, Mode } from '@/data/types';
import { FadeImage } from './fade-image';

const ROUND =
  'absolute top-1/2 inline-flex size-[44px] -translate-y-1/2 items-center justify-center rounded-full bg-surface-container-lowest/90 text-on-surface shadow-sm hover:bg-surface-container-lowest';
const VIEW_ALL =
  'absolute right-md bottom-md inline-flex min-h-[44px] items-center gap-sm rounded-md border border-outline-variant bg-surface-container-lowest px-md text-label-lg text-on-surface hover:border-primary';
const CHIP = 'absolute rounded-sm bg-scrim/70 px-sm py-[2px] text-label-md text-white tabular-nums';

/**
 * Project photos (never floor plans). Phones: full-width swipe. Desktop: one large photo with
 * previous / next that loop, beside the four that follow it; picking one of those jumps to it.
 * Only "View all" opens the gallery page.
 */
export function ProjectHero({
  photos,
  slug,
  mode,
}: {
  photos: MediaItem[];
  slug: string;
  mode: Mode;
}) {
  const [index, setIndex] = useState(0);
  const [swiped, setSwiped] = useState(0);
  const count = photos.length;
  if (!count) {
    return (
      <ProjectImage media={null} alt="No photos uploaded" ratio="3 / 1" sizes="100vw" priority />
    );
  }

  const current = photos[index % count];
  const step = (by: number) => setIndex((i) => (i + by + count) % count);
  const next = Array.from({ length: Math.min(4, count - 1) }, (_, k) => (index + k + 1) % count);

  const viewAll = (className: string) => (
    <ProjectLink slug={slug} path="/gallery" mode={mode} className={className}>
      <Images className="size-4" aria-hidden="true" />
      View all {count} photos
    </ProjectLink>
  );

  return (
    <section aria-label="Photos">
      <div className="relative lg:hidden">
        <div
          onScroll={(e) => {
            const t = e.currentTarget;
            if (t.clientWidth) setSwiped(Math.round(t.scrollLeft / t.clientWidth));
          }}
          tabIndex={0}
          role="group"
          aria-label={`${count} photos, swipe to see more`}
          className="relative no-scrollbar flex snap-x snap-mandatory overflow-x-auto"
        >
          {photos.map((m, i) => (
            <ProjectImage
              key={m.id}
              media={m}
              alt={m.title}
              ratio="4 / 3"
              sizes="(min-width: 480px) 480px, 100vw"
              priority={i === 0}
              className="w-full shrink-0 snap-start"
            />
          ))}
        </div>
        <p className={cn(CHIP, 'bottom-md left-md')} aria-hidden="true">
          {swiped + 1} / {count}
        </p>
        {viewAll(VIEW_ALL)}
      </div>

      <div className="relative hidden h-[440px] grid-cols-4 grid-rows-2 gap-sm lg:grid">
        <div
          className={cn(
            'relative row-span-2 overflow-hidden rounded-lg bg-surface-container-low',
            next.length ? 'col-span-2' : 'col-span-4',
          )}
        >
          <FadeImage media={current} sizes="(min-width: 1280px) 610px, 50vw" priority />
          {count > 1 ? (
            <>
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Previous photo"
                className={cn(ROUND, 'left-md')}
              >
                <ChevronLeft className="size-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Next photo"
                className={cn(ROUND, 'right-md')}
              >
                <ChevronRight className="size-5" aria-hidden="true" />
              </button>
            </>
          ) : null}
          <p className={cn(CHIP, 'bottom-md left-md')} aria-live="polite">
            {index + 1} / {count}
            {current.isArtistImpression ? ' · Artist impression' : ''}
          </p>
        </div>

        {next.map((photo, k) => (
          <button
            key={k}
            type="button"
            onClick={() => setIndex(photo)}
            aria-label={`Show photo ${photo + 1} of ${count}: ${photos[photo].title}`}
            className={cn(
              'relative overflow-hidden rounded-lg bg-surface-container-low hover:opacity-90',
              next.length === 1 && 'col-span-2 row-span-2',
              next.length === 2 && 'row-span-2',
              next.length === 3 && k === 0 && 'col-span-2',
            )}
          >
            <FadeImage media={photos[photo]} sizes="(min-width: 1280px) 300px, 25vw" />
          </button>
        ))}
        {viewAll(VIEW_ALL)}
      </div>
    </section>
  );
}
