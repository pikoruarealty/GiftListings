import type { Metadata } from 'next';
import { getEventRepository, getInventoryRepository, getNewsRepository } from '@/data';
import {
  BadgeCheck,
  BookOpen,
  Briefcase,
  Building2,
  Calculator,
  Newspaper,
  Mail,
  ClipboardList,
  FileText,
  Layers,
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
import { alertChannels } from '@/lib/alerts/config';
import { LEGAL_PAGES } from '@/lib/config/legal';
import { CONTACT, telHref, whatsappHref } from '@/lib/config/site';
import { LanguageSelect } from '@/components/ui/language-select';
import { getT } from '@/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())('Menu'), robots: { index: false, follow: true } };
}

const ICON = 'size-5';

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-sm">
      <h2 className="px-5 text-title-md text-on-surface lg:px-0">{title}</h2>
      <LinkRows>{children}</LinkRows>
    </section>
  );
}

export default async function MenuPage() {
  const [events, hasNews, hasUnits] = await Promise.all([
    getEventRepository().listUpcoming(),
    getNewsRepository().hasAny(),
    getInventoryRepository().hasAny(),
  ]);
  const t = await getT();
  return (
    <>
      <TabHeader title={t('Menu')} />
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-10 pt-lg pb-16 lg:px-8 lg:pt-10 lg:pb-24">
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only">{t('Menu')}</h1>
        <Group title={t('Explore')}>
          <LinkRow
            href="/listings?mode=residential"
            icon={<Building2 className={ICON} aria-hidden="true" />}
            title={t('Residential projects')}
          />
          <LinkRow
            href="/listings?mode=commercial"
            icon={<Briefcase className={ICON} aria-hidden="true" />}
            title={t('Commercial projects')}
          />
          {hasUnits ? (
            <LinkRow
              href="/units"
              icon={<Layers className={ICON} aria-hidden="true" />}
              title={t('Units')}
              detail={t('Booked and not booked, floor by floor')}
            />
          ) : null}
          <LinkRow
            href="/requirements"
            icon={<ClipboardList className={ICON} aria-hidden="true" />}
            title={t('Large and custom spaces')}
            detail={t('Say how much space you need and what matters')}
          />
          <LinkRow
            href="/blocks"
            icon={<LayoutGrid className={ICON} aria-hidden="true" />}
            title={t('City map')}
          />
          <LinkRow
            href="/developers"
            icon={<Users className={ICON} aria-hidden="true" />}
            title={t('Developers')}
          />
          {hasNews || events.length ? (
            <LinkRow
              href="/news"
              icon={<Newspaper className={ICON} aria-hidden="true" />}
              title={t('News and events')}
              detail={t('GIFT City headlines, rules and the event calendar')}
            />
          ) : null}
          <LinkRow
            href="/calculators"
            icon={<Calculator className={ICON} aria-hidden="true" />}
            title={t('Calculators')}
            detail={t('Full price, EMI, buy or rent and more')}
          />
          <LinkRow
            href="/guide"
            icon={<BookOpen className={ICON} aria-hidden="true" />}
            title={t('GIFT City guide')}
            detail={t('SEZ, DTA, RERA, lease and city services')}
          />
          <LinkRow
            href="/certified"
            icon={<BadgeCheck className={ICON} aria-hidden="true" />}
            title={t('GCD Certified')}
            detail={t('What the stamp stands for')}
          />
        </Group>
        <Group title={t('You')}>
          {alertChannels().email ? (
            <LinkRow
              href="/newsletter"
              icon={<Mail className={ICON} aria-hidden="true" />}
              title={t('Newsletter')}
              detail={t('GIFT City news and new buildings by email')}
            />
          ) : null}
          <LinkRow
            href="/my-space"
            icon={<User className={ICON} aria-hidden="true" />}
            title={t('My space')}
            detail={t('Recently viewed, enquiries and area unit')}
          />
        </Group>
        <section className="flex flex-col gap-md px-5 lg:px-0">
          <LanguageSelect showLabel />
          <CurrencySelect label="Show prices in" showLabel />
          <RateNote />
        </section>
        <Group title={t('Talk to an advisor')}>
          <LinkRow
            href={telHref()}
            icon={<Phone className={ICON} aria-hidden="true" />}
            title={t('Call')}
            detail={CONTACT.phoneDisplay}
          />
          <LinkRow
            href={whatsappHref(t('Hi, I am looking at property in GIFT City.'))}
            icon={<WhatsAppIcon className={ICON} />}
            title={t('Chat with us')}
            detail={t('On WhatsApp')}
          />
        </Group>
        <Group title={t('Privacy')}>
          <LinkRow
            href="/your-data"
            icon={<ShieldCheck className={ICON} aria-hidden="true" />}
            title={t('Your data')}
            detail={t('See, correct, delete or withdraw, and complaints')}
          />
          <li>
            <CookieSettingsButton className="min-h-[60px] w-full gap-lg px-0 text-title-lg text-on-surface hover:text-primary [&_svg]:mx-[2px] [&_svg]:size-5 [&_svg]:text-on-surface-variant" />
          </li>
        </Group>
        <Group title={t('Legal')}>
          {LEGAL_PAGES.map((l) => (
            <LinkRow
              key={l.slug}
              href={`/legal/${l.slug}`}
              icon={<FileText className={ICON} aria-hidden="true" />}
              title={t(l.title)}
            />
          ))}
        </Group>
      </div>
    </>
  );
}
