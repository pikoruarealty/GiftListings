'use client';

import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/t';

const NAV = [
  { href: '/listings', label: 'Projects' },
  { href: '/blocks', label: 'City map' },
  { href: '/developers', label: 'Developers' },
  { href: '/guide', label: 'GIFT City guide' },
  { href: '/calculators', label: 'Calculators' },
] as const;

/** Desktop links, with the current section marked. */
export function MainNav({
  hasNews = false,
  hasUnits = false,
}: {
  hasNews?: boolean;
  hasUnits?: boolean;
}) {
  const t = useT();
  const pathname = usePathname();
  const [projects, ...rest] = NAV;
  const links = [
    projects,
    ...(hasUnits ? [{ href: '/units', label: 'Units' }] : []),
    ...rest,
    ...(hasNews ? [{ href: '/news', label: 'News' }] : []),
  ];
  return (
    <nav aria-label={t('Main')} className="flex items-center gap-4 min-[1280px]:gap-6">
      {links.map((item) => {
        // Events and articles are parts of News.
        const part = pathname === '/events' || /^\/articles(\/|$)/.test(pathname);
        const here = item.href === '/news' && part ? '/news' : pathname;
        const current = `${here}/`.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={current ? 'page' : undefined}
            className={cn(
              'inline-flex h-[68px] items-center border-y-2 border-t-transparent text-label-lg font-medium whitespace-nowrap hover:border-b-primary hover:text-primary',
              current ? 'border-b-primary text-primary' : 'border-b-transparent',
            )}
          >
            {t(item.label)}
          </Link>
        );
      })}
    </nav>
  );
}
