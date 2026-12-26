import { AppFrame } from '@/components/layout/app-frame';
import { DesktopHeader } from '@/components/layout/desktop-header';
import { SiteFooter } from '@/components/layout/site-footer';

/**
 * Screens WITHOUT the tab bar: Listings, Project detail, Gallery, Developer pages,
 * block pages, My space, Legal. Each page renders its own BackHeader on mobile.
 */
export default function PlainLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppFrame>
      <DesktopHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </AppFrame>
  );
}
