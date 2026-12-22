'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export interface SectionLink {
  id: string;
  label: string;
}

/**
 * Jump bar that sticks under the header once reached and marks the section in view. It fades
 * out once the last listed section has scrolled past, and returns on the way back up.
 */
export function SectionNav({
  sections,
  label = 'Project sections',
}: {
  sections: SectionLink[];
  label?: string;
}) {
  const [active, setActive] = useState(sections[0]?.id);
  const [past, setPast] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);
  const rowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onScroll = () => {
      const nav = navRef.current;
      if (!nav) return;
      const { bottom } = nav.getBoundingClientRect();
      const line = bottom + 24;
      let current = sections[0]?.id;
      for (const s of sections) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= line) current = s.id;
      }
      setActive(current);
      const last = document.getElementById(sections.at(-1)?.id ?? '');
      setPast(!!last && last.getBoundingClientRect().bottom <= bottom);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [sections]);

  // Keep the active item visible in the row, without moving the page.
  useEffect(() => {
    const row = rowRef.current;
    const link = row?.querySelector<HTMLElement>(`[href="#${active}"]`);
    if (!row || !link) return;
    const left = link.offsetLeft - (row.clientWidth - link.offsetWidth) / 2;
    row.scrollTo({ left, behavior: 'smooth' });
  }, [active]);

  return (
    <nav
      ref={navRef}
      aria-label={label}
      // The page-coloured strip above the box keeps content from showing through the gap.
      className={cn(
        'sticky top-14 z-20 transition-[opacity,visibility] duration-300 lg:top-[68px] lg:-mt-sm lg:bg-surface lg:pt-sm',
        past ? 'invisible opacity-0' : 'visible opacity-100',
      )}
    >
      <div className="border-y border-outline-variant bg-surface-container-lowest lg:rounded-lg lg:border">
        {/* Phones swipe the row. Desktop never scrolls it: one even row, two on narrow laptops. */}
        <div
          ref={rowRef}
          className="relative no-scrollbar flex gap-sm overflow-x-auto px-lg py-sm lg:flex-wrap lg:overflow-visible lg:p-md"
        >
          {sections.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              aria-current={active === s.id ? 'location' : undefined}
              onClick={(e) => {
                e.preventDefault();
                const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                document
                  .getElementById(s.id)
                  ?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
                window.history.replaceState(window.history.state, '', `#${s.id}`);
              }}
              className={cn(
                'inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-full border px-md text-label-lg lg:px-sm xl:grow',
                active === s.id
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-outline-variant text-on-surface hover:border-primary',
              )}
            >
              {s.label}
            </a>
          ))}
        </div>
      </div>
    </nav>
  );
}
