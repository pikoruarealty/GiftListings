import Link from 'next/link';
import { Phone } from 'lucide-react';
import { CONTACT, SITE, telHref } from '@/lib/config/site';

const NAV = [
  { href: '/', label: 'Home' },
  { href: '/listings', label: 'Listings' },
  { href: '/blocks', label: 'Blocks' },
  { href: '/developers', label: 'Developers' },
  { href: '/saved', label: 'Saved' },
] as const;

/** Desktop navigation (from `lg`). Mobile uses the tab bar and per-screen headers. */
export function DesktopHeader() {
  return (
    <header className="sticky top-0 z-40 hidden border-b border-outline-variant bg-surface-container-lowest lg:block">
      <div className="mx-auto flex h-[68px] max-w-[1280px] items-center gap-2xl px-8">
        <Link href="/" className="text-title-md text-primary">
          {SITE.name}
        </Link>
        <nav aria-label="Main" className="flex flex-1 items-center gap-xs">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex min-h-[44px] items-center rounded-md px-md text-label-lg text-on-surface hover:bg-surface-container-low"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <a
          href={telHref()}
          className="inline-flex min-h-[44px] items-center gap-sm rounded-md px-md text-label-lg text-primary hover:bg-primary-tint"
        >
          <Phone className="size-4" aria-hidden="true" />
          {CONTACT.phoneDisplay}
        </a>
      </div>
    </header>
  );
}
