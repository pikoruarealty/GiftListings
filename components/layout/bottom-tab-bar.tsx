'use client';

import { Link, usePathname } from '@/i18n/navigation';
import { Heart, House, LayoutGrid, Menu, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/t';

const ITEMS = [
  { href: '/', label: 'Home', Icon: House },
  { href: '/search', label: 'Search', Icon: Search },
  { href: '/blocks', label: 'Blocks', Icon: LayoutGrid },
  { href: '/saved', label: 'Saved', Icon: Heart },
  { href: '/menu', label: 'Menu', Icon: Menu },
] as const;

/**
 * Mobile tab bar. Rendered only by the (tabs) layout: Home, Search, Blocks, Saved, Menu.
 * Never on Project detail, Gallery or sheets. Hidden from `lg` (desktop uses the header).
 */
export function BottomTabBar() {
  const t = useT();
  const pathname = usePathname();
  return (
    <nav
      aria-label={t('Primary')}
      className="fixed bottom-0 left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 border-t border-outline-variant bg-surface-container-lowest pb-safe lg:hidden"
    >
      <ul className="grid h-[var(--tab-bar-height)] grid-cols-5">
        {ITEMS.map(({ href, label, Icon }) => {
          const active =
            href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href} className="contents">
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-[44px] flex-col items-center justify-center gap-[2px]',
                  active ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface',
                )}
              >
                <Icon className="size-[22px]" strokeWidth={active ? 2.3 : 1.8} aria-hidden="true" />
                <span className={cn('text-label-sm', active ? 'font-bold' : 'font-medium')}>
                  {t(label)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
