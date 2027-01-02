import type { Metadata } from 'next';
import { WithSideAd } from '@/components/ads/with-side-ad';
import { notFound } from 'next/navigation';
import { getArticleRepository } from '@/data';
import { ArticlePicture } from '@/components/articles/article-picture';
import { BackHeader } from '@/components/layout/back-header';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { JsonLd } from '@/components/seo/json-ld';
import { DisclaimerLine } from '@/components/ui/disclaimer-line';
import { getT } from '@/i18n/server';
import { localWords } from '@/i18n/words';
import { blocksOf } from '@/lib/articles/format';
import { SITE } from '@/lib/config/site';
import { formatDate } from '@/lib/format';
import { articleJsonLd } from '@/lib/seo/jsonld';
import { absoluteUrl } from '@/lib/seo/site-url';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = await getArticleRepository().get((await params).slug);
  if (!article) return {};
  // Written in English only: the Hindi and Gujarati addresses point search engines to it.
  const path = `/articles/${article.slug}`;
  const images = article.image ? [{ url: article.image.url, alt: article.image.alt }] : undefined;
  return {
    title: article.title,
    description: article.summary,
    alternates: { canonical: path },
    openGraph: {
      title: article.title,
      description: article.summary,
      url: path,
      siteName: SITE.name,
      type: 'article',
      publishedTime: article.publishedOn,
      modifiedTime: article.updatedOn,
      images,
    },
    twitter: { card: images ? 'summary_large_image' : 'summary' },
  };
}

export default async function ArticlePage({ params }: Props) {
  const article = await getArticleRepository().get((await params).slug);
  if (!article) notFound();
  const t = await getT();
  const date = (value: string) => localWords(formatDate(value), t) ?? '';
  const { image } = article;
  return (
    <>
      <BackHeader title={t('Articles')} backHref="/articles" />
      <WithSideAd contentClassName="max-w-[720px]">
        <article className="flex flex-col gap-lg">
          <Breadcrumbs
            crumbs={[
              { name: t('Home'), path: '/' },
              { name: t('Articles'), path: '/articles' },
              { name: article.title },
            ]}
          />
          <header className="flex flex-col gap-sm">
            <h1 lang="en" className="text-headline-lg text-on-surface">
              {article.title}
            </h1>
            <p className="text-body-sm text-on-surface-variant">
              {date(article.publishedOn)}
              {article.updatedOn > article.publishedOn
                ? ` · ${t('Updated {date}', { date: date(article.updatedOn) })}`
                : null}
            </p>
          </header>
          {image ? (
            <figure className="flex flex-col gap-xs">
              <ArticlePicture
                image={image}
                priority
                sizes="(min-width: 1024px) 720px, 100vw"
                className="rounded-lg"
              />
              <figcaption className="text-body-sm text-on-surface-variant">
                {t('Photo')}:{' '}
                {image.sourceUrl ? (
                  <a
                    href={image.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    {image.credit}
                  </a>
                ) : (
                  image.credit
                )}
                {', '}
                {image.licenceUrl ? (
                  <a
                    href={image.licenceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    {image.licence}
                  </a>
                ) : (
                  image.licence
                )}
              </figcaption>
            </figure>
          ) : null}
          <div lang="en" className="flex flex-col gap-md">
            {blocksOf(article.body).map((block, i) =>
              block.type === 'heading' ? (
                <h2 key={i} className="mt-md text-headline-md text-on-surface">
                  {block.text}
                </h2>
              ) : block.type === 'list' ? (
                <ul
                  key={i}
                  className="flex list-disc flex-col gap-xs pl-5 text-body-md text-on-surface"
                >
                  {block.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p key={i} className="text-body-md text-on-surface">
                  {block.text}
                </p>
              ),
            )}
          </div>
          <section className="flex flex-col gap-xs border-t border-outline-variant pt-lg">
            <h2 className="text-title-lg text-on-surface">{t('Sources')}</h2>
            <ul className="flex flex-col">
              {article.sources.map((source) => (
                <li key={source.url}>
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    lang="en"
                    className="inline-flex min-h-[44px] items-center text-body-md text-primary underline"
                  >
                    {source.title}
                    <span className="sr-only"> ({t('opens in a new tab')})</span>
                  </a>
                  <span className="text-body-sm text-on-surface-variant">
                    {' '}
                    · {source.publisher}
                  </span>
                </li>
              ))}
            </ul>
          </section>
          <DisclaimerLine
            text={[
              article.aiDrafted
                ? t(
                    'Drafted with AI from the sources above, then edited and published by our team.',
                  )
                : null,
              t('Check the sources before you act. This is not investment or legal advice.'),
            ]
              .filter(Boolean)
              .join(' ')}
          />
          <JsonLd data={articleJsonLd(article, absoluteUrl(`/articles/${article.slug}`))} />
        </article>
      </WithSideAd>
    </>
  );
}
