'use client';

import { MoneyRange } from '@/components/ui/money';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ProjectLink } from '@/components/ui/project-link';
import { cn } from '@/lib/utils';
import type { Mode } from '@/data/types';
import { useT } from '@/i18n/t';

export interface HeroSlide {
  slug: string;
  name: string;
  priceMinInr: number | null;
  priceMaxInr: number | null;
  locationText: string;
  hasRera: boolean;
  imageUrl: string;
  imageAlt: string;
}

/**
 * Full-width featured banner. Native scroll-snap (no carousel library), swipeable,
 * autoplays every 5s, pauses on hover/touch/focus, and does not autoplay for people who
 * prefer reduced motion. No pause button (user decision). Only the first slide is eager-loaded.
 */
export function FeaturedCarousel({ slides, mode }: { slides: HeroSlide[]; mode: Mode }) {
  const t = useT();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (paused || reduce || slides.length < 2) return;
    const id = window.setInterval(() => {
      const track = trackRef.current;
      if (!track) return;
      const next = (Math.round(track.scrollLeft / track.clientWidth) + 1) % slides.length;
      track.scrollTo({ left: next * track.clientWidth, behavior: 'smooth' });
    }, 5000);
    return () => window.clearInterval(id);
  }, [paused, slides.length]);

  const goTo = (i: number) =>
    trackRef.current?.scrollTo({ left: i * trackRef.current.clientWidth, behavior: 'smooth' });

  return (
    <section
      aria-label={t('Featured projects')}
      aria-roledescription="carousel"
      className="on-dark relative h-[400px] w-full overflow-hidden lg:h-[540px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        ref={trackRef}
        onScroll={(e) => {
          const track = e.currentTarget;
          if (track.clientWidth) setIndex(Math.round(track.scrollLeft / track.clientWidth));
        }}
        className="no-scrollbar flex h-full w-full snap-x snap-mandatory overflow-x-auto scroll-smooth"
      >
        {slides.map((s, i) => (
          <ProjectLink
            key={s.slug}
            slug={s.slug}
            mode={mode}
            aria-roledescription="slide"
            aria-label={`${t('{number} of {total}', { number: i + 1, total: slides.length })}: ${s.name} (${t('opens in a new tab')})`}
            className="relative block h-full w-full shrink-0 snap-start focus-visible:outline-offset-[-4px]"
          >
            <Image
              src={s.imageUrl}
              alt={s.imageAlt}
              fill
              sizes="100vw"
              loading={i === 0 ? 'eager' : undefined}
              fetchPriority={i === 0 ? 'high' : undefined}
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-scrim/85 via-scrim/30 to-scrim/25" />
            <div className="absolute inset-x-0 bottom-24 lg:bottom-32">
              <div className="mx-auto flex max-w-[1280px] flex-col gap-sm px-5 text-on-primary lg:px-8">
                <div className="flex items-center gap-sm">
                  <span className="truncate text-title-lg lg:text-[40px] lg:leading-[48px] lg:font-bold lg:tracking-tight">
                    {s.name}
                  </span>
                  {s.hasRera ? (
                    <span className="shrink-0 rounded-sm bg-positive-container px-sm py-0.5 text-label-sm text-on-positive-container">
                      RERA
                    </span>
                  ) : null}
                </div>
                <p className="text-title-md tabular-nums lg:text-[22px] lg:leading-[28px]">
                  <MoneyRange min={s.priceMinInr} max={s.priceMaxInr} />
                </p>
                <p className="text-body-sm opacity-90 lg:text-body-md">{s.locationText}</p>
              </div>
            </div>
          </ProjectLink>
        ))}
      </div>

      {slides.length > 1 ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-24 lg:bottom-32">
          <div className="mx-auto flex max-w-[1280px] justify-end px-lg lg:px-8">
            <div className="pointer-events-auto -mb-[18px] flex items-center">
              {slides.map((s, i) => (
                <button
                  key={s.slug}
                  type="button"
                  aria-label={`${t('Show slide {number}', { number: i + 1 })}: ${s.name}`}
                  aria-current={i === index}
                  onClick={() => goTo(i)}
                  className="inline-flex h-[44px] min-w-6 items-center justify-center rounded-full"
                >
                  <span
                    className={cn(
                      'h-2 rounded-full transition-all',
                      i === index
                        ? 'w-5 bg-surface-container-lowest'
                        : 'w-2 bg-surface-container-lowest/50',
                    )}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
