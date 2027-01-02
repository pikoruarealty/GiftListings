import type { Metadata } from 'next';
import { Fragment } from 'react';
import { getArticleRepository } from '@/data';
import { AdSlot } from '@/components/ads/ad-slot';
import { ArticlePicture } from '@/components/articles/article-picture';
import { BackHeader } from '@/components/layout/back-header';
import { NewsTabs } from '@/components/news/news-tabs';
import { Pager } from '@/components/news/pager';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { EmptyState } from '@/components/ui/empty-state';
import { Link } from '@/i18n/navigation';
import { getT } from '@/i18n/server';
import { localWords } from '@/i18n/words';
import { formatDate } from '@/lib/format';
import { pageMetadata } from '@/lib/seo/metadata';

const PER_PAGE = 10;
/** A banner comes after this many articles. */
const BEFORE_AD = 3;

export const generateMetadata = (): Promise<Metadata> =>
  pageMetadata({
    title: 'Articles about GIFT City',
    description: 'What is new in GIFT City, explained from official sources.',
    path: '/articles',
  });

export default async function ArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const [all, t, query] = await Promise.all([getArticleRepository().list(), getT(), searchParams]);
  const pages = Math.max(1, Math.ceil(all.length / PER_PAGE));
  const at = Math.min(pages, Math.max(1, Math.trunc(Number(query.page)) || 1));
  return (
    <>
      <BackHeader title={t('Articles')} backHref="/menu" />
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-lg px-5 pt-lg pb-16 *:max-w-[896px] lg:px-8 lg:pt-6 lg:pb-24">
        <Breadcrumbs crumbs={[{ name: t('Home'), path: '/' }, { name: t('Articles') }]} />
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only">
          {t('Articles about GIFT City')}
        </h1>
        <NewsTabs current="/articles" />
        {all.length ? (
          <>
            <ul className="divide-y divide-outline-variant border-b border-outline-variant">
              {all.slice((at - 1) * PER_PAGE, at * PER_PAGE).map((article, i, shown) => (
                <Fragment key={article.id}>
                  <li>
                    <Link
                      href={`/articles/${article.slug}`}
                      className="group flex flex-col gap-md py-lg sm:flex-row sm:items-start"
                    >
                      {article.image ? (
                        <ArticlePicture
                          image={article.image}
                          sizes="(min-width: 640px) 240px, 100vw"
                          className="w-full shrink-0 rounded-lg sm:w-[240px]"
                        />
                      ) : null}
                      {/* English only: said to a screen reader too. */}
                      <span lang="en" className="flex min-w-0 flex-col gap-xs">
                        <span className="text-title-lg text-on-surface group-hover:text-primary">
                          {article.title}
                        </span>
                        <span className="text-body-md text-on-surface-variant">
                          {article.summary}
                        </span>
                        <span className="text-body-sm text-on-surface-variant">
                          {localWords(formatDate(article.publishedOn), t)}
                        </span>
                      </span>
                    </Link>
                  </li>
                  {i === Math.min(BEFORE_AD, shown.length) - 1 ? (
                    <li className="empty:hidden">
                      <AdSlot place="news" className="py-lg" />
                    </li>
                  ) : null}
                </Fragment>
              ))}
            </ul>
            <Pager path="/articles" at={at} pages={pages} />
          </>
        ) : (
          <EmptyState
            title={t('No articles yet')}
            description={t('We write when there is something new to say.')}
          />
        )}
      </div>
    </>
  );
}
