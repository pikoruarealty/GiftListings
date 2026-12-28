'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/t';

export interface SectionLink {
  id: string;
  label: string;
}

/**
 * Jump bar that sticks under the header once reached and marks the section in view. It fades
 * out once the last listed section has scrolled past, and returns on the way back up.
 */
export function SectionNav({ sections, label }: { sections: SectionLink[]; label?: string }) {
  const t = useT();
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
      aria-label={label ?? t('Project sections')}
      className={cn(
        'sticky top-14 z-20 border-b border-outline-variant bg-surface transition-[opacity,visibility] duration-300 lg:top-[68px]',
        past ? 'invisible opacity-0' : 'visible opacity-100',
      )}
    >
      <div
        ref={rowRef}
        className="relative -mb-px no-scrollbar flex gap-xl overflow-x-auto max-lg:px-5"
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
              'inline-flex min-h-[52px] shrink-0 items-center border-b-[3px] text-label-lg focus-visible:outline-offset-[-2px]',
              active === s.id
                ? 'border-primary text-on-surface'
                : 'border-transparent text-on-surface-variant hover:text-on-surface',
            )}
          >
            {t(s.label)}
          </a>
        ))}
      </div>
    </nav>
  );
}
