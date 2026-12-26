import { Link } from '@/i18n/navigation';
import { Phone } from 'lucide-react';
import { getEventRepository } from '@/data';
import { BrandMark } from '@/components/ui/brand-mark';
import { CurrencySelect } from '@/components/ui/currency-select';
import { CONTACT, SITE, telHref } from '@/lib/config/site';
import { MainNav } from './main-nav';
import { LanguageSelect } from '@/components/ui/language-select';

/** Desktop navigation (from `lg`). Mobile uses the tab bar and per-screen headers. */
export async function DesktopHeader() {
  const events = await getEventRepository().listUpcoming();
  return (
    <header className="sticky top-0 z-40 hidden border-b border-outline-variant bg-surface-container-lowest lg:block">
      {/* Equal side columns keep the links in the true centre of the bar. */}
      <div className="mx-auto grid h-[68px] max-w-[1280px] grid-cols-[1fr_auto_1fr] items-center gap-sm px-4 xl:gap-lg xl:px-8">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-sm justify-self-start text-title-md text-primary"
        >
          <BrandMark />
          {SITE.name}
        </Link>
        <MainNav hasEvents={events.length > 0} />
        <div className="flex items-center gap-sm justify-self-end">
          <LanguageSelect />
          <CurrencySelect />
          <a
            href={telHref()}
            aria-label={CONTACT.phoneDisplay}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-sm rounded-md px-sm text-label-lg whitespace-nowrap text-primary hover:bg-primary-tint"
          >
            <Phone className="size-4" aria-hidden="true" />
            {/* The number needs a wide screen; below it the icon still calls. */}
            <span className="hidden min-[1360px]:inline">{CONTACT.phoneDisplay}</span>
          </a>
        </div>
      </div>
    </header>
  );
}
