'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, Images } from 'lucide-react';
import { ProjectImage } from '@/components/ui/project-image';
import { ProjectLink } from '@/components/ui/project-link';
import { cn } from '@/lib/utils';
import type { MediaItem, Mode } from '@/data/types';
import { FadeImage } from './fade-image';
import { TourButton } from './lead-button';
import { useT } from '@/i18n/t';

const ROUND =
  'absolute top-1/2 inline-flex size-[44px] -translate-y-1/2 items-center justify-center rounded-full bg-surface-container-lowest text-on-surface hover:text-primary';
const ON_PHOTO =
  'absolute right-md inline-flex min-h-[44px] items-center gap-sm rounded-md bg-surface-container-lowest px-md text-label-lg text-on-surface hover:text-primary';
const VIEW_ALL = `${ON_PHOTO} bottom-md`;
const TOUR = `${ON_PHOTO} top-md`;
const CHIP = 'absolute rounded-sm bg-scrim/70 px-sm py-[2px] text-label-md text-white tabular-nums';

/**
 * Project photos (never floor plans). Phones: full-width swipe. Desktop: one large photo with
 * previous / next that loop, beside the four that follow it; picking one of those jumps to it.
 * Only "View all" opens the gallery page. A single photo has no counter and no gallery to open.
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
  const t = useT();
  const [index, setIndex] = useState(0);
  const [swiped, setSwiped] = useState(0);
  const count = photos.length;
  if (!count) {
    return (
      <div className="relative">
        <ProjectImage
          media={null}
          alt={t('No photos yet')}
          ratio="5 / 2"
          className="lg:rounded-lg"
          sizes="100vw"
          priority
        />
        <TourButton className={TOUR} />
      </div>
    );
  }

  const current = photos[index % count];
  const step = (by: number) => setIndex((i) => (i + by + count) % count);
  const next = Array.from({ length: Math.min(4, count - 1) }, (_, k) => (index + k + 1) % count);

  const viewAll =
    count > 1 ? (
      <ProjectLink slug={slug} path="/gallery" mode={mode} className={VIEW_ALL}>
        <Images className="size-4" aria-hidden="true" />
        {t('View all {count} photos', { count })}
      </ProjectLink>
    ) : null;

  return (
    <section aria-label={t('Photos')}>
      <div className="relative lg:hidden">
        <div
          onScroll={(e) => {
            const row = e.currentTarget;
            if (row.clientWidth) setSwiped(Math.round(row.scrollLeft / row.clientWidth));
          }}
          tabIndex={0}
          role="group"
          aria-label={t('{count} photos, swipe to see more', { count })}
          className="relative no-scrollbar flex snap-x snap-mandatory overflow-x-auto"
        >
          {photos.map((m, i) => (
            <ProjectImage
              key={m.id}
              media={m}
              alt={m.title}
              ratio="4 / 3"
              sizes="100vw"
              priority={i === 0}
              className="w-full shrink-0 snap-start sm:max-h-[60dvh]"
            />
          ))}
        </div>
        {count > 1 ? (
          <p className={cn(CHIP, 'bottom-md left-md')} aria-hidden="true">
            {swiped + 1} / {count}
          </p>
        ) : null}
        <TourButton className={TOUR} />
        {viewAll}
      </div>

      <div className="relative hidden h-[480px] grid-cols-4 grid-rows-2 gap-sm overflow-hidden rounded-lg lg:grid">
        <div
          className={cn(
            'relative row-span-2 overflow-hidden bg-surface-container',
            next.length ? 'col-span-2' : 'col-span-4',
          )}
        >
          <FadeImage media={current} sizes="(min-width: 1280px) 610px, 50vw" priority />
          {count > 1 ? (
            <>
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label={t('Previous photo')}
                className={cn(ROUND, 'left-md')}
              >
                <ChevronLeft className="size-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label={t('Next photo')}
                className={cn(ROUND, 'right-md')}
              >
                <ChevronRight className="size-5" aria-hidden="true" />
              </button>
            </>
          ) : null}
          {count > 1 || current.isArtistImpression ? (
            <p className={cn(CHIP, 'bottom-md left-md')} aria-live="polite">
              {[
                count > 1 ? `${index + 1} / ${count}` : '',
                current.isArtistImpression ? t('Artist impression') : '',
              ]
                .filter(Boolean)
                .join(', ')}
            </p>
          ) : null}
        </div>

        {next.map((photo, k) => (
          <button
            key={k}
            type="button"
            onClick={() => setIndex(photo)}
            aria-label={`${t('Show photo {number} of {total}', { number: photo + 1, total: count })}: ${photos[photo].title}`}
            className={cn(
              'relative overflow-hidden bg-surface-container hover:opacity-90 focus-visible:outline-offset-[-3px]',
              next.length === 1 && 'col-span-2 row-span-2',
              next.length === 2 && 'row-span-2',
              next.length === 3 && k === 0 && 'col-span-2',
            )}
          >
            <FadeImage media={photos[photo]} sizes="(min-width: 1280px) 300px, 25vw" />
          </button>
        ))}
        <TourButton className={TOUR} />
        {viewAll}
      </div>
    </section>
  );
}
