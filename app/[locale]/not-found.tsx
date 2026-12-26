import { Building2, House } from 'lucide-react';
import { AppFrame } from '@/components/layout/app-frame';
import { DesktopHeader } from '@/components/layout/desktop-header';
import { SiteFooter } from '@/components/layout/site-footer';
import { LinkButton } from '@/components/ui/button';
import { useT } from '@/i18n/t';

export default function NotFound() {
  const t = useT();
  return (
    <AppFrame>
      <DesktopHeader />
      <main
        id="main"
        className="flex flex-1 flex-col items-center justify-center gap-md px-lg py-2xl text-center"
      >
        <h1 className="text-headline-lg text-on-surface">{t('Page not found')}</h1>
        <p className="max-w-[24rem] text-body-md text-on-surface-variant">
          {t('This page does not exist or the project is no longer listed.')}
        </p>
        <div className="flex gap-sm">
          <LinkButton href="/">
            <House className="size-4" aria-hidden="true" />
            {t('Home')}
          </LinkButton>
          <LinkButton href="/listings" variant="secondary">
            <Building2 className="size-4" aria-hidden="true" />
            {t('Listings')}
          </LinkButton>
        </div>
      </main>
      <SiteFooter />
    </AppFrame>
  );
}
