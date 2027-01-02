'use client';

import { usePathname } from 'next/navigation';
import {
  Bell,
  Building2,
  ChartColumn,
  Calculator,
  CalendarDays,
  Download,
  FolderKanban,
  House,
  Inbox,
  Languages,
  Layers,
  LogOut,
  Mail,
  Megaphone,
  Newspaper,
  PenLine,
  Rss,
  ShieldCheck,
} from 'lucide-react';
import { AppShell } from '@astryxdesign/core/AppShell';
import { Button } from '@astryxdesign/core/Button';
import { SideNav, SideNavHeading, SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { SITE } from '@/lib/config/site';

const LINKS = [
  { href: '/admin', label: 'Projects', icon: FolderKanban },
  { href: '/admin/enquiries', label: 'Enquiries', icon: Inbox },
  { href: '/admin/analytics', label: 'Analytics', icon: ChartColumn },
  { href: '/admin/alerts', label: 'Alerts', icon: Bell },
  { href: '/admin/updates', label: 'Updates', icon: Newspaper },
  { href: '/admin/units', label: 'GujRERA units', icon: Layers },
  { href: '/admin/home', label: 'Home page', icon: House },
  { href: '/admin/developers', label: 'Developers', icon: Building2 },
  { href: '/admin/names', label: 'Names', icon: Languages },
  { href: '/admin/news', label: 'News', icon: Rss },
  { href: '/admin/articles', label: 'Articles', icon: PenLine },
  { href: '/admin/events', label: 'Events', icon: CalendarDays },
  { href: '/admin/newsletter', label: 'Newsletter', icon: Mail },
  { href: '/admin/ads', label: 'Ads', icon: Megaphone },
  { href: '/admin/calculators', label: 'Calculator rates', icon: Calculator },
  { href: '/admin/import', label: 'Import', icon: Download },
  { href: '/admin/privacy', label: 'Privacy', icon: ShieldCheck },
];

/** The frame of every signed-in admin screen: a side panel beside the page (a drawer on phones). */
export function AdminShell({
  email,
  signOut,
  children,
}: {
  email: string;
  signOut: () => Promise<void>;
  children: React.ReactNode;
}) {
  const path = usePathname();
  // Project screens sit under Projects.
  const current = (href: string) =>
    href === '/admin'
      ? path === href || path.startsWith('/admin/projects')
      : path === href || path.startsWith(`${href}/`);

  return (
    <AppShell
      contentPadding={6}
      sideNav={
        <SideNav
          collapsible
          header={<SideNavHeading heading={SITE.name} subheading="Admin" headingHref="/admin" />}
          footer={
            <VStack gap={2}>
              <Text type="supporting">{email}</Text>
              <form action={signOut}>
                <Button
                  type="submit"
                  label="Sign out"
                  variant="ghost"
                  icon={<LogOut aria-hidden="true" />}
                />
              </form>
            </VStack>
          }
        >
          <SideNavSection title="Manage" isHeaderHidden>
            {LINKS.map((l) => (
              <SideNavItem
                key={l.href}
                label={l.label}
                href={l.href}
                icon={l.icon}
                isSelected={current(l.href)}
              />
            ))}
          </SideNavSection>
        </SideNav>
      }
    >
      <div id="main">{children}</div>
    </AppShell>
  );
}
