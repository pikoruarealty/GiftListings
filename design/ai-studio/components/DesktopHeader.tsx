'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Phone } from 'lucide-react';
import { useApp } from '@/components/AppProvider';

const DESKTOP_NAV = [
  { href: '/', label: 'Home' },
  { href: '/listings?category=residential', label: 'Residential', match: '/listings' },
  { href: '/listings?category=commercial', label: 'Commercial' },
  { href: '/blocks', label: 'Blocks' },
  { href: '/developers', label: 'Developers' },
  { href: '/saved', label: 'Saved' },
] as const;

export function DesktopHeader() {
  const pathname = usePathname();
  const { openLeadSheet } = useApp();

  return (
    <header className="hidden lg:block sticky top-0 z-40 bg-surface-container-lowest border-b border-outline-variant">
      <div className="max-w-[1280px] mx-auto px-8 h-[68px] flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <Link
          href="/"
          className="text-title-md font-bold tracking-tight text-primary whitespace-nowrap shrink-0"
        >
          GIFT Listings
        </Link>

        {/* Zone 2: Clean single-line typography navigation links */}
        <nav aria-label="Desktop navigation" className="flex items-center gap-7">
          {DESKTOP_NAV.map((item) => {
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : item.href === '/blocks'
                ? pathname.startsWith('/blocks')
                : item.href === '/developers'
                ? pathname.startsWith('/developers')
                : item.href === '/saved'
                ? pathname.startsWith('/saved')
                : false;
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`text-body-md whitespace-nowrap shrink-0 hover:text-primary hover:underline underline-offset-4 ${
                  isActive ? 'text-primary font-bold' : 'text-on-surface-variant font-medium'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Single primary CTA */}
        <button
          type="button"
          onClick={() => openLeadSheet('sobha-dream-heights')}
          className="h-10 px-5 rounded-lg bg-primary text-on-primary text-label-lg inline-flex items-center gap-2 whitespace-nowrap shrink-0 hover:opacity-95"
        >
          <Phone className="w-4 h-4" aria-hidden="true" />
          <span>Talk to advisor</span>
        </button>
      </div>
    </header>
  );
}
