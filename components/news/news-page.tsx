import { getNewsRepository } from '@/data';
import type { NewsItem } from '@/data/types';
import { BackHeader } from '@/components/layout/back-header';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { DisclaimerLine } from '@/components/ui/disclaimer-line';
import { EmptyState } from '@/components/ui/empty-state';
import { getT } from '@/i18n/server';
import { NewsList } from './news-list';
import { NewsTabs } from './news-tabs';

const PARTS = {
  news: {
    tab: '/news',
    title: 'News',
    heading: 'GIFT City news',
    empty: 'No news listed yet',
  },
  rules: {
    tab: '/news/rules',
    title: 'Rules',
    heading: 'Rules and official announcements',
    empty: 'No announcements listed yet',
  },
} as const;

/** The news or the rules page: the same list, from different sources. */
export async function NewsPage({ part }: { part: NewsItem['part'] }) {
  const [items, t] = await Promise.all([getNewsRepository().list(part), getT()]);
  const { tab, title, heading, empty } = PARTS[part];
  return (
    <>
      <BackHeader title={t(title)} backHref="/menu" />
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-lg px-5 pt-lg pb-16 *:max-w-[896px] lg:px-8 lg:pt-6 lg:pb-24">
        <Breadcrumbs crumbs={[{ name: t('Home'), path: '/' }, { name: t(title) }]} />
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only">{t(heading)}</h1>
        <NewsTabs current={tab} />
        <DisclaimerLine
          text={t(
            'These headlines belong to their publishers and we have not checked them. This is not investment or legal advice.',
          )}
        />
        {items.length ? (
          <NewsList items={items} />
        ) : (
          <EmptyState title={t(empty)} description={t('New items appear here as we find them.')} />
        )}
      </div>
    </>
  );
}
