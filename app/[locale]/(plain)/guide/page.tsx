import { MessageCircleQuestion } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { BackHeader } from '@/components/layout/back-header';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { LinkButton } from '@/components/ui/button';
import { getT } from '@/i18n/server';
import { localWords } from '@/i18n/words';
import { assistantOn } from '@/lib/ai/assistant';
import { isLanguage } from '@/lib/config/consent';
import { GUIDE, GUIDE_GROUPS, type GuideEntry } from '@/lib/config/guide';
import { formatDate } from '@/lib/format';
import { pageMetadata } from '@/lib/seo/metadata';

export const generateMetadata = (): Promise<Metadata> =>
  pageMetadata({
    title: 'GIFT City guide',
    description:
      'SEZ, DTA, IFSC, RERA, carpet area, the 99-year lease and city services, explained with sources.',
    path: '/guide',
  });

export default async function GuidePage() {
  const t = await getT();
  const locale = await getLocale();
  const language = isLanguage(locale) ? locale : 'en';
  const groups = Object.keys(GUIDE_GROUPS) as GuideEntry['group'][];

  return (
    <>
      <BackHeader title={t('GIFT City guide')} backHref="/" />
      <div className="mx-auto w-full max-w-[1280px] px-5 pt-lg pb-16 *:max-w-[720px] lg:px-8 lg:pt-6 lg:pb-24">
        <Breadcrumbs crumbs={[{ name: t('Home'), path: '/' }, { name: t('GIFT City guide') }]} />
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only lg:mt-lg">
          {t('GIFT City guide')}
        </h1>
        <p className="text-body-lg mt-sm text-on-surface">
          {t('Terms and rules in plain words, with where each comes from.')}
        </p>
        {assistantOn() ? (
          <LinkButton href="/guide/ask" className="mt-md">
            <MessageCircleQuestion className="size-4" aria-hidden="true" />
            {t('Ask a question')}
          </LinkButton>
        ) : null}

        <nav aria-label={t('On this page')} className="mt-lg border-y border-outline-variant py-sm">
          <ul className="flex flex-wrap gap-x-lg">
            {GUIDE.map((entry) => (
              <li key={entry.id}>
                <a
                  href={`#${entry.id}`}
                  className="inline-flex min-h-[44px] items-center text-body-md text-primary underline"
                >
                  {entry.term[language]}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {groups.map((group) => (
          <section key={group} className="mt-xl" aria-labelledby={`group-${group}`}>
            <h2 id={`group-${group}`} className="text-headline-md text-on-surface">
              {GUIDE_GROUPS[group][language]}
            </h2>
            {GUIDE.filter((e) => e.group === group).map((entry) => (
              <article
                key={entry.id}
                id={entry.id}
                className="scroll-mt-[80px] border-b border-outline-variant py-lg last:border-b-0"
              >
                <h3 className="text-title-lg text-on-surface">{entry.term[language]}</h3>
                <p className="mt-sm text-body-md text-on-surface">{entry.text[language]}</p>
                <p className="mt-sm text-body-sm text-on-surface-variant">
                  {entry.sources.length ? (
                    <>
                      {t('Source')}:{' '}
                      {entry.sources.map((source, i) => (
                        <span key={source.url}>
                          {i ? '; ' : ''}
                          <a
                            href={source.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            lang="en"
                            className="underline hover:text-primary"
                          >
                            {source.name}
                            <span className="sr-only"> ({t('opens in a new tab')})</span>
                          </a>
                        </span>
                      ))}
                      {' · '}
                    </>
                  ) : null}
                  {t('as of {date}', { date: localWords(formatDate(entry.asOf), t) ?? '' })}
                </p>
              </article>
            ))}
          </section>
        ))}
      </div>
    </>
  );
}
