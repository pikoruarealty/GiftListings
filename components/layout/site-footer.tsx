import { Link } from '@/i18n/navigation';
import { ArrowUp, ChevronDown, Facebook, Instagram, Linkedin, Phone, Youtube } from 'lucide-react';
import {
  getBlockRepository,
  getDeveloperRepository,
  getEventRepository,
  getProjectRepository,
} from '@/data';
import { CookieSettingsButton } from '@/components/privacy/cookie-settings-button';
import { CurrencySelect } from '@/components/ui/currency-select';
import { RateNote } from '@/components/ui/money';
import { ProjectLink } from '@/components/ui/project-link';
import { WhatsAppIcon } from '@/components/ui/whatsapp-icon';
import { XIcon } from '@/components/ui/x-icon';
import { FOOTER_DISCLAIMER } from '@/lib/config/legal';
import { CONTACT, SITE, SOCIAL, SUPPORT_EMAIL, telHref, whatsappHref } from '@/lib/config/site';
import { formatDate } from '@/lib/format';
import { parseListingsParams, toProjectQuery } from '@/lib/listings-params';
import type { ProjectSummary, Stage } from '@/data/types';
import { FooterLinkTabs } from './footer-link-tabs';
import { COMMERCIAL_LINKS, RESIDENTIAL_LINKS, SEARCH_TABS, type FooterLink } from './footer-links';
import { LanguageSelect } from '@/components/ui/language-select';
import { getT } from '@/i18n/server';
import { useT, type T } from '@/i18n/t';
import { localWords } from '@/i18n/words';

const LINK =
  'inline-flex min-h-[44px] items-center text-body-sm text-on-surface-variant hover:text-primary lg:min-h-[28px]';
const HEADING = 'text-title-lg text-on-surface';
const RULE = 'border-t border-outline-variant';
const BUTTON =
  'inline-flex min-h-[44px] items-center justify-center gap-sm rounded-md px-lg text-label-lg';

const COMPANY: FooterLink[] = [
  { label: 'Terms', href: '/legal/terms' },
  { label: 'Privacy', href: '/legal/privacy' },
  { label: 'Cookies', href: '/legal/cookies' },
  { label: 'Consent', href: '/legal/consent' },
  { label: 'Your data', href: '/your-data' },
  { label: 'Disclaimer', href: '/legal/disclaimer' },
  { label: 'RERA information', href: '/legal/rera-information' },
];
const EXPLORE: FooterLink[] = [
  { label: 'All projects', href: '/listings' },
  { label: 'Block map', href: '/blocks' },
  { label: 'Developers', href: '/developers' },
  { label: 'GIFT City guide', href: '/guide' },
  { label: 'Calculators', href: '/calculators' },
  { label: 'GCD Certified', href: '/certified' },
  { label: 'Saved', href: '/saved' },
  { label: 'My space', href: '/my-space' },
];
const FOLLOW = [
  { key: 'facebook', name: 'Facebook', Icon: Facebook },
  { key: 'instagram', name: 'Instagram', Icon: Instagram },
  { key: 'x', name: 'X', Icon: XIcon },
  { key: 'linkedin', name: 'LinkedIn', Icon: Linkedin },
  { key: 'youtube', name: 'YouTube', Icon: Youtube },
] as const;

/** Both modes together, each project once. */
async function projectsByStage(stage: Stage): Promise<ProjectSummary[]> {
  const repo = getProjectRepository();
  const pages = await Promise.all(
    (['residential', 'commercial'] as const).map((mode) =>
      repo.list({ mode, stages: [stage], sort: 'newest', pageSize: 30 }),
    ),
  );
  return unique(pages.flatMap((p) => p.items));
}

function unique<T extends { id: string }>(rows: T[]): T[] {
  return [...new Map(rows.map((r) => [r.id, r])).values()];
}

/** Keeps only the links whose filter matches at least one project. */
async function withResults(links: FooterLink[]): Promise<FooterLink[]> {
  const repo = getProjectRepository();
  const counts = await Promise.all(
    links.map(async ({ href }) => {
      const raw = Object.fromEntries(new URLSearchParams(href.split('?')[1] ?? ''));
      const { total } = await repo.list({
        ...toProjectQuery(parseListingsParams(raw)),
        pageSize: 1,
      });
      return total;
    }),
  );
  return links.filter((_, i) => counts[i] > 0);
}

async function footerData(t: T) {
  const projects = getProjectRepository();
  const blocks = getBlockRepository();
  const [
    residential,
    commercial,
    tabs,
    launches,
    building,
    resBlocks,
    comBlocks,
    developers,
    slugs,
  ] = await Promise.all([
    withResults(RESIDENTIAL_LINKS),
    withResults(COMMERCIAL_LINKS),
    Promise.all(SEARCH_TABS.map(async (t) => ({ ...t, links: await withResults(t.links) }))),
    projectsByStage('new_launch'),
    projectsByStage('under_construction'),
    blocks.listBlocks('residential'),
    blocks.listBlocks('commercial'),
    getDeveloperRepository().list(),
    projects.listAllSlugs(),
  ]);
  const usedBlocks = unique([...resBlocks, ...comBlocks].filter((b) => b.projectCount > 0));
  const updated = slugs
    .map((s) => s.updatedAt)
    .sort()
    .at(-1);

  const columns = [
    { heading: 'Residential', links: residential },
    { heading: 'Commercial', links: commercial },
    {
      heading: 'Blocks',
      links: usedBlocks.length
        ? [
            ...usedBlocks.slice(0, 4).map((b) => ({
              label: t('Block {block} · Zone {zone}', { block: b.blockNo, zone: b.zoneNo }),
              href: `/blocks/${b.slug}`,
            })),
            { label: 'View all blocks', href: '/blocks' },
          ]
        : [],
    },
    {
      heading: 'Developers',
      links: developers.length
        ? [
            ...developers
              .slice(0, 5)
              .map((d) => ({ label: d.name, href: `/developers/${d.slug}` })),
            { label: 'View all developers', href: '/developers' },
          ]
        : [],
    },
  ];

  const events = await getEventRepository().listUpcoming();

  return {
    // Linked only while there is something to show.
    explore: events.length ? [...EXPLORE, { label: 'Events', href: '/events' }] : EXPLORE,
    columns: columns.filter((c) => c.links.length),
    tabs: tabs.filter((t) => t.links.length),
    lists: [
      { heading: 'New launched projects', items: launches },
      { heading: 'Under construction projects', items: building },
    ].filter((l) => l.items.length),
    updated: formatDate(updated),
  };
}

function Links({ links, className }: { links: FooterLink[]; className?: string }) {
  const t = useT();
  return (
    <ul className={className ?? 'flex flex-col'}>
      {links.map((l) => (
        <li key={l.label}>
          <Link href={l.href} className={LINK}>
            {t(l.label)}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ProjectList({ heading, items }: { heading: string; items: ProjectSummary[] }) {
  const t = useT();
  const row = (p: ProjectSummary) => (
    <li key={p.id}>
      <ProjectLink slug={p.slug} className={LINK}>
        {p.name}
      </ProjectLink>
    </li>
  );
  return (
    <div>
      <p className={HEADING}>{t(heading)}</p>
      <ul className="mt-xs">{items.slice(0, 3).map(row)}</ul>
      {items.length > 3 ? (
        <details className="group">
          <summary className="cursor-pointer list-none text-body-sm text-primary group-open:hidden">
            {t('View {count} more', { count: items.length - 3 })}
          </summary>
          <ul>{items.slice(3).map(row)}</ul>
        </details>
      ) : null}
    </div>
  );
}

/** Site footer: advisor strip, search links, then company, explore and follow. */
export async function SiteFooter() {
  const t = await getT();
  const data = await footerData(t);
  const { columns } = data;
  const social = FOLLOW.flatMap(({ key, name, Icon }) => {
    const href = SOCIAL[key];
    return href ? [{ key, name, Icon, href }] : [];
  });

  return (
    <footer className={`mt-auto bg-surface-container-low ${RULE}`}>
      <div className="border-b border-outline-variant bg-primary-tint">
        <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-sm px-lg py-md lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <p className="flex flex-wrap items-baseline justify-between gap-md">
            <span className={HEADING}>{t('Talk to an advisor')}</span>
            <span className="text-body-md text-on-surface-variant">{CONTACT.phoneDisplay}</span>
          </p>
          <div className="grid grid-cols-2 gap-sm lg:flex">
            <a
              href={telHref()}
              className={`${BUTTON} bg-primary text-on-primary hover:bg-[#0b4d5b]`}
            >
              <Phone className="size-4" aria-hidden="true" />
              {t('Call')}
            </a>
            <a
              href={whatsappHref(t('Hi, I am looking at projects on {site}.', { site: SITE.name }))}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${t('Chat with us')} WhatsApp (${t('opens in a new tab')})`}
              className={`${BUTTON} border border-outline-variant bg-surface-container-lowest text-on-surface hover:border-positive`}
            >
              <WhatsAppIcon className="size-5 text-positive" />
              {t('Chat with us')}
            </a>
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-lg px-lg py-lg lg:px-8">
        {/* Phones: accordions. */}
        <div className="divide-y divide-outline-variant border-b border-outline-variant lg:hidden">
          {columns.map((c, i) => (
            <details key={c.heading} open={i === 0} className="group">
              <summary
                className={`flex min-h-[48px] cursor-pointer list-none items-center justify-between ${HEADING}`}
              >
                {t(c.heading)}
                <ChevronDown
                  className="size-4 transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <Links links={c.links} className="flex flex-col pb-sm" />
            </details>
          ))}
        </div>

        {/* Desktop: everything open. */}
        <div className="hidden grid-cols-4 gap-xl lg:grid">
          {columns.map((c) => (
            <nav key={c.heading} aria-label={t(c.heading)}>
              <p className={HEADING}>{t(c.heading)}</p>
              <Links links={c.links} className="mt-xs flex flex-col" />
            </nav>
          ))}
        </div>
        <div className={`hidden grid-cols-3 gap-xl pt-lg lg:grid ${RULE}`}>
          {data.lists.map((list) => (
            <ProjectList key={list.heading} {...list} />
          ))}
        </div>
        <div className={`hidden pt-md lg:block ${RULE}`}>
          <FooterLinkTabs tabs={data.tabs} />
        </div>

        <div className="flex flex-col gap-xs">
          <LanguageSelect showLabel className="self-start" />
          <CurrencySelect label="Show prices in" showLabel className="self-start" />
          <RateNote />
        </div>

        <div
          className={`grid gap-md lg:grid-cols-3 lg:gap-xl lg:pt-lg ${RULE} border-t-0 lg:border-t`}
        >
          <nav aria-label={t('Company')}>
            <p className={HEADING}>{t('Company')}</p>
            <ul className="flex flex-wrap gap-x-md">
              <li>
                <a href={telHref()} className={LINK}>
                  {t('Contact')}
                </a>
              </li>
              {COMPANY.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={LINK}>
                    {t(l.label)}
                  </Link>
                </li>
              ))}
              <li>
                <CookieSettingsButton className={LINK} />
              </li>
            </ul>
          </nav>
          <nav aria-label={t('Explore')}>
            <p className={HEADING}>{t('Explore')}</p>
            <Links links={data.explore} className="flex flex-wrap gap-x-md" />
          </nav>
          {social.length ? (
            <div>
              <p className={HEADING}>{t('Follow')}</p>
              <ul className="mt-sm flex gap-sm">
                {social.map(({ key, name, Icon, href }) => (
                  <li key={key}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${name} (${t('opens in a new tab')})`}
                      className="inline-flex size-[44px] items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary"
                    >
                      <Icon className="size-4" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        <div className={`flex flex-col gap-sm pt-md text-label-md text-on-surface-variant ${RULE}`}>
          <p>
            {t(FOOTER_DISCLAIMER)}{' '}
            <Link href="/legal/disclaimer" className="text-primary underline">
              {t('Read more')}
            </Link>
            {data.updated
              ? ` · ${t('Data last updated {date}', { date: localWords(data.updated, t) ?? '' })}`
              : ''}
          </p>
          <div className="flex items-end justify-between gap-md">
            <div className="flex flex-col gap-xs lg:flex-1 lg:flex-row lg:justify-between">
              {SUPPORT_EMAIL ? <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> : null}
              <p className="lg:ml-auto">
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
      </div>
    </footer>
  );
}
