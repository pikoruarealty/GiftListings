import { Link } from '@/i18n/navigation';
import { ArrowUp, Facebook, Instagram, Linkedin, Phone, Youtube } from 'lucide-react';
import {
  getEventRepository,
  getNewsRepository,
  getInventoryRepository,
  getProjectRepository,
} from '@/data';
import { CookieSettingsButton } from '@/components/privacy/cookie-settings-button';
import { BrandMark } from '@/components/ui/brand-mark';
import { buttonVariants } from '@/components/ui/button';
import { CurrencySelect } from '@/components/ui/currency-select';
import { LanguageSelect } from '@/components/ui/language-select';
import { RateNote } from '@/components/ui/money';
import { WhatsAppIcon } from '@/components/ui/whatsapp-icon';
import { XIcon } from '@/components/ui/x-icon';
import { FOOTER_DISCLAIMER } from '@/lib/config/legal';
import { CONTACT, SITE, SOCIAL, SUPPORT_EMAIL, telHref, whatsappHref } from '@/lib/config/site';
import { alertChannels } from '@/lib/alerts/config';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { getT } from '@/i18n/server';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';

const LINK =
  'inline-flex min-h-[44px] items-center text-body-sm text-on-surface-variant hover:text-primary lg:min-h-[32px]';
const HEADING = 'text-title-sm text-on-surface';

interface FooterLink {
  label: string;
  href: string;
}

const EXPLORE: FooterLink[] = [
  { label: 'All projects', href: '/listings' },
  { label: 'Large and custom spaces', href: '/requirements' },
  { label: 'City map', href: '/blocks' },
  { label: 'Developers', href: '/developers' },
  { label: 'GIFT City guide', href: '/guide' },
  { label: 'Calculators', href: '/calculators' },
  { label: 'GCD Certified', href: '/certified' },
];
const YOURS: FooterLink[] = [
  { label: 'Saved', href: '/saved' },
  { label: 'My space', href: '/my-space' },
  { label: 'Your data', href: '/your-data' },
];
const LEGAL: FooterLink[] = [
  { label: 'Terms', href: '/legal/terms' },
  { label: 'Privacy', href: '/legal/privacy' },
  { label: 'Cookies', href: '/legal/cookies' },
  { label: 'Consent', href: '/legal/consent' },
  { label: 'Disclaimer', href: '/legal/disclaimer' },
  { label: 'RERA information', href: '/legal/rera-information' },
];
const FOLLOW = [
  { key: 'facebook', name: 'Facebook', Icon: Facebook },
  { key: 'instagram', name: 'Instagram', Icon: Instagram },
  { key: 'x', name: 'X', Icon: XIcon },
  { key: 'linkedin', name: 'LinkedIn', Icon: Linkedin },
  { key: 'youtube', name: 'YouTube', Icon: Youtube },
] as const;

function Column({
  heading,
  links,
  children,
  wide = false,
}: {
  /** Both phone columns, its links side by side. */
  wide?: boolean;
  heading: string;
  links: FooterLink[];
  children?: React.ReactNode;
}) {
  const t = useT();
  return (
    <nav aria-label={t(heading)} className={cn(wide && 'col-span-2 lg:col-span-1')}>
      <p className={cn(HEADING, 'mb-xs')}>{t(heading)}</p>
      <ul
        className={cn(
          'flex flex-col items-start',
          wide && 'grid grid-cols-2 gap-x-xl lg:flex lg:gap-x-0',
        )}
      >
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className={LINK}>
              {t(l.label)}
            </Link>
          </li>
        ))}
        {children}
      </ul>
    </nav>
  );
}

/** Site footer: the advisor band, then three short columns and the legal line. */
export async function SiteFooter() {
  const t = await getT();
  const [slugs, events, hasNews, hasUnits] = await Promise.all([
    getProjectRepository().listAllSlugs(),
    getEventRepository().listUpcoming(),
    getNewsRepository().hasAny(),
    getInventoryRepository().hasAny(),
  ]);
  const updated = formatDate(
    slugs
      .map((s) => s.updatedAt)
      .sort()
      .at(-1),
  );
  // Linked only while there is something to show.
  const [all, ...others] = EXPLORE;
  const explore = [
    all!,
    ...(hasUnits ? [{ label: 'Units', href: '/units' }] : []),
    ...others,
    ...(hasNews || events.length ? [{ label: 'News and events', href: '/news' }] : []),
  ];
  const social = FOLLOW.flatMap(({ key, name, Icon }) => {
    const href = SOCIAL[key];
    return href ? [{ key, name, Icon, href }] : [];
  });

  return (
    <footer className="mt-auto bg-surface-container-low">
      <div className="on-dark bg-indigo text-on-primary">
        <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-xl px-5 py-12 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div>
            <p className="text-headline-lg">{t('Talk to an advisor')}</p>
            <p className="mt-xs text-body-md text-on-indigo-variant">
              {t('Ask about price, availability or who can buy.')}
            </p>
            <p className="mt-xs text-body-md text-on-indigo-variant lg:hidden">
              {CONTACT.phoneDisplay}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-sm lg:flex">
            <a href={telHref()} className={buttonVariants({ variant: 'inverse', size: 'lg' })}>
              <Phone className="size-4" aria-hidden="true" />
              {t('Call')}
            </a>
            <a
              href={whatsappHref(t('Hi, I am looking at projects on {site}.', { site: SITE.name }))}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${t('Chat with us')} WhatsApp (${t('opens in a new tab')})`}
              className={cn(
                buttonVariants({ variant: 'tertiary', size: 'lg' }),
                'border border-on-indigo-variant/50 text-on-primary hover:bg-on-primary/10',
              )}
            >
              <WhatsAppIcon className="size-5" />
              {t('Chat with us')}
            </a>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1280px] px-5 py-11 lg:px-8">
        <div className="grid grid-cols-2 gap-xl lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="col-span-2 lg:col-span-1">
            <p className="flex items-center gap-sm text-title-md text-indigo">
              <BrandMark />
              {SITE.name}
            </p>
            <p className="mt-md max-w-[18rem] text-body-sm text-on-surface-variant">
              {t('Residential and commercial property in GIFT City, Gandhinagar.')}
            </p>
            {social.length ? (
              <ul aria-label={t('Follow')} className="mt-md flex gap-sm">
                {social.map(({ key, name, Icon, href }) => (
                  <li key={key}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${name} (${t('opens in a new tab')})`}
                      className="inline-flex size-[44px] items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest hover:border-primary"
                    >
                      <Icon className="size-4" />
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <Column heading="Explore" links={explore} />
          <Column
            heading="Yours"
            links={[
              ...YOURS,
              ...(alertChannels().email ? [{ label: 'Newsletter', href: '/newsletter' }] : []),
            ]}
          >
            <li>
              <CookieSettingsButton className={LINK} />
            </li>
          </Column>
          <Column heading="Legal" links={LEGAL} wide>
            <li>
              <a href={telHref()} className={LINK}>
                {t('Contact')}
              </a>
            </li>
          </Column>
        </div>

        {/* Phones have no header menu for these. */}
        <div className="mt-xl flex flex-wrap gap-x-xl gap-y-md lg:hidden">
          <LanguageSelect showLabel className="flex-col items-start" />
          <CurrencySelect label="Show prices in" showLabel className="flex-col items-start" />
        </div>

        <div className="mt-xl flex items-end justify-between gap-md border-t border-outline-variant pt-lg text-label-md text-on-surface-variant">
          <div className="flex flex-col gap-xs">
            <p>
              {t(FOOTER_DISCLAIMER)}{' '}
              <Link href="/legal/disclaimer" className="text-primary underline">
                {t('Read more')}
              </Link>
              {updated
                ? ` · ${t('Data last updated {date}', { date: localWords(updated, t) ?? '' })}`
                : ''}
            </p>
            <RateNote />
            {SUPPORT_EMAIL ? <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> : null}
            <p>
              © {new Date().getFullYear()} {SITE.name}. {t('All rights reserved.')}
            </p>
          </div>
          <a
            href="#top"
            aria-label={t('Back to top')}
            className="inline-flex size-[44px] shrink-0 items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest text-primary lg:hidden"
          >
            <ArrowUp className="size-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
