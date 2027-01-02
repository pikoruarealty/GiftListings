'use client';

/**
 * One sponsored banner, said to be so. Counted once when half of it has been on screen for a
 * second, and again when tapped.
 */
import { useEffect, useRef } from 'react';
import Image from 'next/image';
import type { Advert } from '@/data/types';
import { adSizeOf, AD_SIZES } from '@/lib/ads';
import { useT } from '@/i18n/t';
import { cn } from '@/lib/utils';

const count = (id: string, kind: 'view' | 'tap') =>
  navigator.sendBeacon?.('/api/events/ad', JSON.stringify({ id, kind }));

export function AdBanner({ advert, className }: { advert: Advert; className?: string }) {
  const t = useT();
  const box = useRef<HTMLElement>(null);
  const { width, height } = advert.image;
  const widest = AD_SIZES[adSizeOf(advert.image)].show;

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          timer ??= setTimeout(() => {
            count(advert.id, 'view');
            watch.disconnect();
          }, 1000);
        } else if (timer) {
          clearTimeout(timer);
          timer = null;
        }
      },
      { threshold: 0.5 },
    );
    watch.observe(element);
    return () => {
      watch.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [advert.id]);

  return (
    // `data-ad`: an advertiser's call or WhatsApp link is not one of ours to count.
    <aside
      ref={box}
      data-ad
      aria-label={t('Sponsored')}
      className={cn('w-full', className)}
      style={{ maxWidth: widest }}
    >
      <p className="text-label-md text-on-surface-variant">
        {t('Sponsored')} · {advert.advertiser}
      </p>
      <a
        href={advert.url}
        target="_blank"
        rel="sponsored noopener noreferrer"
        onClick={() => count(advert.id, 'tap')}
        className="mt-xs block"
      >
        <Image
          src={advert.image.url}
          alt={advert.alt}
          width={advert.image.width}
          height={advert.image.height}
          sizes={`(min-width: ${widest + 40}px) ${widest}px, 100vw`}
          style={{ aspectRatio: `${width} / ${height}` }}
          className="h-auto w-full rounded-lg object-cover"
        />
        <span className="sr-only">({t('opens in a new tab')})</span>
      </a>
      {advert.caption ? (
        <p className="mt-xs text-body-sm text-on-surface">{advert.caption}</p>
      ) : null}
    </aside>
  );
}
