import { Link } from '@/i18n/navigation';
import { Heart, Phone } from 'lucide-react';
import { getEventRepository } from '@/data';
import { BrandMark } from '@/components/ui/brand-mark';
import { buttonVariants } from '@/components/ui/button';
import { CONTACT, SITE, telHref } from '@/lib/config/site';
import { getT } from '@/i18n/server';
import { cn } from '@/lib/utils';
import { LanguagePriceMenu } from './language-price-menu';
import { MainNav } from './main-nav';

/** Desktop navigation (from `lg`). Mobile uses the tab bar and per-screen headers. */
export async function DesktopHeader() {
  const t = await getT();
  const events = await getEventRepository().listUpcoming();
  return (
    <header
      data-site-header
      className="sticky top-0 z-40 hidden border-b border-outline-variant bg-surface-container-lowest lg:block"
    >
      <div className="mx-auto flex h-[68px] max-w-[1280px] items-center gap-10 px-8">
        <Link
          href="/"
          data-brand
          className="inline-flex min-h-[44px] items-center gap-sm text-title-md whitespace-nowrap text-indigo"
        >
          <BrandMark />
          {SITE.name}
        </Link>
        <MainNav hasEvents={events.length > 0} />
        <div className="ml-auto flex items-center gap-xs">
          <LanguagePriceMenu />
          <Link
            href="/saved"
            aria-label={t('Saved')}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-sm rounded-md px-sm text-label-lg hover:bg-surface-container-low"
          >
            <Heart className="size-4" aria-hidden="true" />
            <span className="hidden min-[1200px]:inline">{t('Saved')}</span>
          </Link>
          <a
            href={telHref()}
            aria-label={CONTACT.phoneDisplay}
            className={cn(buttonVariants({ variant: 'secondary' }), 'ml-sm')}
          >
            <Phone className="size-4" aria-hidden="true" />
            {/* The number needs a wide screen; below it the icon still calls. */}
            <span className="hidden min-[1200px]:inline">{CONTACT.phoneDisplay}</span>
          </a>
        </div>
      </div>
    </header>
  );
}
