import { Link } from '@/i18n/navigation';
import { User } from 'lucide-react';
import { BrandMark } from '@/components/ui/brand-mark';
import { SITE } from '@/lib/config/site';
import { useT } from '@/i18n/t';

/** The phone header of the Home page. Desktop uses DesktopHeader. */
export function HomeBar() {
  const t = useT();
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-outline-variant bg-surface pr-sm pl-5 lg:hidden">
      <Link
        href="/"
        className="inline-flex min-h-[44px] items-center gap-sm text-title-md whitespace-nowrap text-indigo"
      >
        <BrandMark />
        {SITE.name}
      </Link>
      <Link
        href="/my-space"
        aria-label={t('My space')}
        className="inline-flex size-[44px] items-center justify-center rounded-full text-on-surface hover:bg-surface-container-low"
      >
        <User className="size-5" aria-hidden="true" />
      </Link>
    </header>
  );
}
