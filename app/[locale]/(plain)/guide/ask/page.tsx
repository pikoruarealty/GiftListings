import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { AskChat } from '@/components/guide/ask-chat';
import { BackHeader } from '@/components/layout/back-header';
import { getT } from '@/i18n/server';
import { assistantOn } from '@/lib/ai/assistant';
import { isLanguage } from '@/lib/config/consent';
import { GUIDE } from '@/lib/config/guide';
import { pageMetadata } from '@/lib/seo/metadata';

export const generateMetadata = (): Promise<Metadata> =>
  pageMetadata({
    title: 'Ask about GIFT City',
    description:
      'Questions about GIFT City and its property, answered from our guide and listings.',
    path: '/guide/ask',
    noindex: true,
  });

export default async function AskPage() {
  if (!assistantOn()) notFound();
  const t = await getT();
  const locale = await getLocale();
  const language = isLanguage(locale) ? locale : 'en';

  return (
    <>
      <BackHeader title={t('Ask about GIFT City')} backHref="/guide" />
      <div className="mx-auto w-full max-w-[1280px] px-5 pt-lg pb-16 *:max-w-[720px] lg:px-8 lg:pt-8 lg:pb-24">
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only">
          {t('Ask about GIFT City')}
        </h1>
        <AskChat
          language={language}
          terms={Object.fromEntries(GUIDE.map((e) => [e.id, e.term[language]]))}
        />
      </div>
    </>
  );
}
