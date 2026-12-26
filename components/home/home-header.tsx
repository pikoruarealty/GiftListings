'use client';

import { Link } from '@/i18n/navigation';
import { useEffect, useState } from 'react';
import { User } from 'lucide-react';
import { BrandMark } from '@/components/ui/brand-mark';
import { SITE } from '@/lib/config/site';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/t';

/**
 * Mobile header for Home: transparent over the banner, solid once the page scrolls.
 * (Desktop uses DesktopHeader.) Fixed inside the phone column.
 */
export function HomeHeader() {
  const t = useT();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={cn(
        'fixed top-0 left-1/2 z-30 flex w-full max-w-[480px] -translate-x-1/2 items-center justify-between px-lg py-md transition-colors lg:hidden',
        scrolled
          ? 'border-b border-outline-variant bg-surface-container-lowest text-on-surface'
          : 'on-dark bg-gradient-to-b from-scrim/60 to-transparent text-on-primary',
      )}
    >
      <Link
        href="/"
        className="inline-flex min-h-[44px] items-center gap-sm text-headline-md tracking-tight whitespace-nowrap"
      >
        <BrandMark />
        {SITE.name}
      </Link>
      <Link
        href="/my-space"
        aria-label={t('My space')}
        className={cn(
          'inline-flex size-[44px] shrink-0 items-center justify-center rounded-full',
          scrolled ? 'bg-surface-container-low text-on-surface' : 'bg-scrim/35 text-on-primary',
        )}
      >
        <User className="size-5" aria-hidden="true" />
      </Link>
    </header>
  );
}
