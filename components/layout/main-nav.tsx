'use client';

import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/t';

const NAV = [
  { href: '/', label: 'Home' },
  { href: '/listings', label: 'Listings' },
  { href: '/blocks', label: 'Blocks' },
  { href: '/developers', label: 'Developers' },
  { href: '/calculators', label: 'Calculators' },
  { href: '/saved', label: 'Saved' },
  { href: '/my-space', label: 'My space' },
] as const;

/** Desktop links, with the current section marked. */
export function MainNav({ hasEvents = false }: { hasEvents?: boolean }) {
  const t = useT();
  const pathname = usePathname();
  const links = hasEvents ? [...NAV, { href: '/events', label: 'Events' }] : NAV;
  return (
    <nav aria-label={t('Main')} className="flex items-center gap-xs">
      {links.map((item) => {
        const current =
          item.href === '/' ? pathname === '/' : `${pathname}/`.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={current ? 'page' : undefined}
            className={cn(
              'inline-flex min-h-[44px] items-center rounded-md px-xs text-label-lg whitespace-nowrap hover:bg-surface-container-low xl:px-md',
              current ? 'bg-primary-tint text-primary' : 'text-on-surface',
            )}
          >
            {t(item.label)}
          </Link>
        );
      })}
    </nav>
  );
}
