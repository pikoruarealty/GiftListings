import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LegalSections } from '@/components/legal/legal-sections';
import { BackHeader } from '@/components/layout/back-header';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { LinkRow, LinkRows } from '@/components/ui/link-rows';
import {
  CONSENT_VERSION,
  DRAFT_NOTICE,
  isLanguage,
  LANGUAGES,
  wording,
} from '@/lib/config/consent';
import { disclaimerIn } from '@/lib/config/disclaimer';
import { LEGAL_PAGE_BODY, LEGAL_PAGES, LEGAL_UPDATED } from '@/lib/config/legal';
import { formatDate } from '@/lib/format';
import { pageMetadata } from '@/lib/seo/metadata';
import { getT } from '@/i18n/server';
import { getLocale } from 'next-intl/server';
import type { T } from '@/i18n/t';
import { localWords } from '@/i18n/words';

type Props = { params: Promise<{ slug: string }> };

const find = (slug: string) => LEGAL_PAGES.find((p) => p.slug === slug);

export function generateStaticParams() {
  return LEGAL_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = find((await params).slug);
  if (!page) return {};
  return pageMetadata({
    title: page.title,
    description: `${page.title} for GiftCityDekho.`,
    path: `/legal/${page.slug}`,
  });
}

/** The words on the two boxes today, in every language. */
function CurrentWording({ t }: { t: T }) {
  return (
    <section className="flex flex-col gap-md">
      <h2 className="text-title-lg text-on-surface">
        {t('The wording now (version {version})', { version: CONSENT_VERSION })}
      </h2>
      {LANGUAGES.map(({ code, name }) => {
        const text = wording(code);
        return (
          <div key={code} lang={code} className="flex flex-col gap-xs">
            <h3 className="text-title-sm text-on-surface">{name}</h3>
            <ul className="list-disc pl-xl text-body-md text-on-surface">
              <li>{text.contact}</li>
              <li>{text.offers}</li>
            </ul>
            <p className="text-body-sm text-on-surface-variant">{text.notice}</p>
          </div>
        );
      })}
    </section>
  );
}

export default async function LegalPage({ params }: Props) {
  const page = find((await params).slug);
  if (!page) notFound();
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  // The disclaimer is written in all three languages; the policies only in English so far.
  const language = page.slug === 'disclaimer' && isLanguage(locale) ? locale : 'en';
  const sections = page.slug === 'disclaimer' ? disclaimerIn(language) : LEGAL_PAGE_BODY[page.slug];
  return (
    <>
      <BackHeader title={t(page.title)} backHref="/menu" />
      <div className="mx-auto w-full max-w-[1280px] px-5 pt-lg pb-16 *:max-w-[720px] lg:px-8 lg:pt-6 lg:pb-24">
        <Breadcrumbs crumbs={[{ name: t('Home'), path: '/' }, { name: t(page.title) }]} />
        <h1 className="text-headline-lg text-on-surface lg:mt-lg">{t(page.title)}</h1>
        <p className="mt-xs text-label-md text-on-surface-variant">
          {t(DRAFT_NOTICE)}{' '}
          {t('Last changed {date}.', { date: localWords(formatDate(LEGAL_UPDATED), t) ?? '' })}
          {locale === language ? '' : ` ${t('The policy below is in English.')}`}
        </p>
        <div className="mt-lg flex flex-col gap-xl">
          {/* A policy is not translated until a lawyer has settled it. */}
          <div lang={language} className="flex flex-col gap-xl">
            <LegalSections sections={sections} />
          </div>
          {page.slug === 'consent' ? <CurrentWording t={t} /> : null}
        </div>
        <nav aria-label={t('Other legal pages')} className="mt-2xl">
          <LinkRows className="-mx-lg lg:mx-0">
            <LinkRow href="/your-data" title={t('Your data')} />
            {LEGAL_PAGES.filter((p) => p.slug !== page.slug).map((p) => (
              <LinkRow key={p.slug} href={`/legal/${p.slug}`} title={t(p.title)} />
            ))}
          </LinkRows>
        </nav>
      </div>
    </>
  );
}
