'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/', label: 'Home' },
  { href: '/listings', label: 'Listings' },
  { href: '/blocks', label: 'Blocks' },
  { href: '/developers', label: 'Developers' },
  { href: '/saved', label: 'Saved' },
  { href: '/my-space', label: 'My space' },
] as const;

/** Desktop links, with the current section marked. */
export function MainNav({ hasEvents = false }: { hasEvents?: boolean }) {
  const pathname = usePathname();
  const links = hasEvents ? [...NAV, { href: '/events', label: 'Events' }] : NAV;
  return (
    <nav aria-label="Main" className="flex items-center gap-xs">
      {links.map((item) => {
        const current =
          item.href === '/' ? pathname === '/' : `${pathname}/`.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={current ? 'page' : undefined}
            className={cn(
              'inline-flex min-h-[44px] items-center rounded-md px-md text-label-lg hover:bg-surface-container-low',
              current ? 'bg-primary-tint text-primary' : 'text-on-surface',
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
