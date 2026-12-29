'use client';

/** Tells the header when the page's dark section has scrolled out from behind it. */
import { useEffect, useRef } from 'react';

/** A little past the header, so the header is light again when the page rests on the matches. */
const HEADER_PX = 84;

export function HeaderTone({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const seen = new IntersectionObserver(
      ([entry]) => document.body.toggleAttribute('data-past-hero', !entry!.isIntersecting),
      { rootMargin: `-${HEADER_PX}px 0px 0px 0px` },
    );
    seen.observe(ref.current!);
    return () => {
      seen.disconnect();
      document.body.removeAttribute('data-past-hero');
    };
  }, []);

  return (
    <div ref={ref} data-dark-hero>
      {children}
    </div>
  );
}
