'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Search, LayoutGrid, Heart, Menu } from 'lucide-react';

const NAV_ITEMS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/search', label: 'Search', icon: Search },
  { href: '/blocks', label: 'Blocks', icon: LayoutGrid },
  { href: '/saved', label: 'Saved', icon: Heart },
  { href: '/menu', label: 'Menu', icon: Menu },
] as const;

export function BottomTabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary navigation"
      className="lg:hidden fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] z-40 bg-surface-container-lowest border-t border-outline-variant grid grid-cols-5 h-16"
    >
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active =
          href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 ${
              active ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Icon
              className="w-[22px] h-[22px]"
              strokeWidth={active ? 2.2 : 1.8}
              fill={active && (href === '/saved' || href === '/') ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
            <span className={`text-label-sm ${active ? 'font-bold' : 'font-medium'}`}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
