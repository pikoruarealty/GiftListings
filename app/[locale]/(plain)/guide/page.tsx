import { MessageCircleQuestion } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { BackHeader } from '@/components/layout/back-header';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { LinkButton } from '@/components/ui/button';
import { LinkRow, LinkRows } from '@/components/ui/link-rows';
import { getT } from '@/i18n/server';
import { assistantOn } from '@/lib/ai/assistant';
import { isLanguage } from '@/lib/config/consent';
import { GUIDE_GROUPS, visibleGuide, type GuideGroup } from '@/lib/config/guide';
import { pageMetadata } from '@/lib/seo/metadata';

export const generateMetadata = (): Promise<Metadata> =>
  pageMetadata({
    title: 'GIFT City guide',
    description:
      'GIFT City, IFSC, SEZ and DTA explained: setting up a business, office leasing, NRI rules, a glossary and more, with sources.',
    path: '/guide',
  });

export default async function GuidePage() {
  const t = await getT();
  const locale = await getLocale();
  const language = isLanguage(locale) ? locale : 'en';
  const entries = visibleGuide();
  // A group with nothing to show (tax, until reviewed) is left out.
  const groups = (Object.keys(GUIDE_GROUPS) as GuideGroup[])
    .map((group) => ({ group, topics: entries.filter((e) => e.group === group) }))
    .filter(({ topics }) => topics.length);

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

        {groups.map(({ group, topics }) => (
          <section key={group} className="mt-xl" aria-labelledby={`group-${group}`}>
            <h2 id={`group-${group}`} className="text-headline-md text-on-surface">
              {GUIDE_GROUPS[group][language]}
            </h2>
            <LinkRows className="mt-sm">
              {topics.map((entry) => (
                <LinkRow
                  key={entry.id}
                  href={`/guide/${entry.id}`}
                  title={entry.term[language]}
                  detail={entry.summary[language]}
                />
              ))}
            </LinkRows>
          </section>
        ))}
      </div>
    </>
  );
}
