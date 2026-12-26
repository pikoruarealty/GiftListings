'use client';

import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/t';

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
              'inline-flex min-h-[44px] items-center rounded-full px-md text-label-lg hover:bg-surface-container-low',
              current ? 'bg-primary-tint text-primary' : 'font-semibold text-on-surface-variant',
            )}
          >
            {t(item.label)}
          </Link>
        );
      })}
    </nav>
  );
}
