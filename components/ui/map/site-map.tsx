'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { cn } from '@/lib/utils';
import type { MapViewProps } from './types';

const LeafletMap = dynamic(() => import('./leaflet-map'), { ssr: false });

/**
 * A map in a box of fixed shape. The library and the map pictures are fetched only when the box
 * is nearly on screen.
 */
export function SiteMap({
  label,
  className,
  ...view
}: MapViewProps & {
  /** Accessible name of the map. */
  label: string;
  /** Sets the box's shape, such as an aspect ratio. */
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setNear(true);
        watch.disconnect();
      },
      { rootMargin: '200px' },
    );
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);

  return (
    <div
      ref={box}
      role="region"
      aria-label={label}
      // isolate: Leaflet's own stacking order stays under the site's headers and tab bar.
      className={cn(
        'relative isolate z-0 w-full overflow-hidden rounded-md border border-outline-variant bg-surface-container-low',
        className,
      )}
    >
      {near ? (
        <div className="absolute inset-0">
          <LeafletMap {...view} />
        </div>
      ) : null}
    </div>
  );
}
