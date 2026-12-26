import type { Metadata } from 'next';
import { getEventRepository } from '@/data';
import {
  BadgeCheck,
  Building2,
  Briefcase,
  CalendarDays,
  FileText,
  LayoutGrid,
  Phone,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import { TabHeader } from '@/components/layout/tab-header';
import { CookieSettingsButton } from '@/components/privacy/cookie-settings-button';
import { CurrencySelect } from '@/components/ui/currency-select';
import { LinkRow, LinkRows } from '@/components/ui/link-rows';
import { RateNote } from '@/components/ui/money';
import { WhatsAppIcon } from '@/components/ui/whatsapp-icon';
import { LEGAL_PAGES } from '@/lib/config/legal';
import { CONTACT, telHref, whatsappHref } from '@/lib/config/site';

export const metadata: Metadata = { title: 'Menu', robots: { index: false, follow: true } };

const ICON = 'size-5';

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-sm">
      <h2 className="px-lg text-title-sm text-on-surface-variant lg:px-0">{title}</h2>
      <LinkRows>{children}</LinkRows>
    </section>
  );
}

export default async function MenuPage() {
  const events = await getEventRepository().listUpcoming();
  return (
    <>
      <TabHeader title="Menu" />
      <div className="mx-auto flex w-full max-w-[960px] flex-col gap-xl py-lg lg:px-8 lg:py-xl">
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only">Menu</h1>
        <Group title="Explore">
          <LinkRow
            href="/listings?mode=residential"
            icon={<Building2 className={ICON} aria-hidden="true" />}
            title="Residential projects"
          />
          <LinkRow
            href="/listings?mode=commercial"
            icon={<Briefcase className={ICON} aria-hidden="true" />}
            title="Commercial projects"
          />
          <LinkRow
            href="/blocks"
            icon={<LayoutGrid className={ICON} aria-hidden="true" />}
            title="Block map"
          />
          <LinkRow
            href="/developers"
            icon={<Users className={ICON} aria-hidden="true" />}
            title="Developers"
          />
          {events.length ? (
            <LinkRow
              href="/events"
              icon={<CalendarDays className={ICON} aria-hidden="true" />}
              title="Events in GIFT City"
            />
          ) : null}
          <LinkRow
            href="/certified"
            icon={<BadgeCheck className={ICON} aria-hidden="true" />}
            title="GCD Certified"
            detail="What the stamp stands for"
          />
        </Group>
        <Group title="You">
          <LinkRow
            href="/my-space"
            icon={<User className={ICON} aria-hidden="true" />}
            title="My space"
            detail="Recently viewed, enquiries and area unit"
          />
        </Group>
        <section className="flex flex-col gap-sm px-lg lg:px-0">
          <CurrencySelect label="Show prices in" showLabel />
          <RateNote />
        </section>
        <Group title="Talk to an advisor">
          <LinkRow
            href={telHref()}
            icon={<Phone className={ICON} aria-hidden="true" />}
            title="Call"
            detail={CONTACT.phoneDisplay}
          />
          <LinkRow
            href={whatsappHref('Hi, I am looking at property in GIFT City.')}
            icon={<WhatsAppIcon className={ICON} />}
            title="Chat with us"
            detail="On WhatsApp"
          />
        </Group>
        <Group title="Privacy">
          <LinkRow
            href="/your-data"
            icon={<ShieldCheck className={ICON} aria-hidden="true" />}
            title="Your data"
            detail="See, correct, delete or withdraw, and complaints"
          />
          <li>
            <CookieSettingsButton className="min-h-[60px] w-full px-lg text-title-sm text-on-surface hover:bg-surface-container-low" />
          </li>
        </Group>
        <Group title="Legal">
          {LEGAL_PAGES.map((l) => (
            <LinkRow
              key={l.slug}
              href={`/legal/${l.slug}`}
              icon={<FileText className={ICON} aria-hidden="true" />}
              title={l.title}
            />
          ))}
        </Group>
      </div>
    </>
  );
}
