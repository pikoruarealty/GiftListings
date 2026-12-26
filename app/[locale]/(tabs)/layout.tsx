import { AppFrame } from '@/components/layout/app-frame';
import { BottomTabBar } from '@/components/layout/bottom-tab-bar';
import { DesktopHeader } from '@/components/layout/desktop-header';
import { SiteFooter } from '@/components/layout/site-footer';

/**
 * Tab screens: Home, Search, Blocks, Saved, Menu. The ONLY layout that renders the
 * bottom tab bar. Space is reserved for it so it never covers content.
 */
export default function TabsLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppFrame className="pb-[calc(var(--tab-bar-height)+env(safe-area-inset-bottom))] lg:pb-0">
      <DesktopHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <BottomTabBar />
    </AppFrame>
  );
}
