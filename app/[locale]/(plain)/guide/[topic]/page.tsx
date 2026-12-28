import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { CalculatorIcon } from '@/components/calculators/icon';
import { GuideBody } from '@/components/guide/guide-body';
import { BackHeader } from '@/components/layout/back-header';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { LinkRow, LinkRows } from '@/components/ui/link-rows';
import { getT } from '@/i18n/server';
import { localWords } from '@/i18n/words';
import { calculatorBySlug } from '@/lib/calc';
import { isLanguage, type Language } from '@/lib/config/consent';
import { GUIDE_GROUPS, visibleGuide, type GuideSource } from '@/lib/config/guide';
import { formatDate } from '@/lib/format';
import { pageMetadata } from '@/lib/seo/metadata';

type Props = { params: Promise<{ topic: string }> };

const find = async ({ params }: Props) => {
  const { topic } = await params;
  return visibleGuide().find((entry) => entry.id === topic);
};

const language = async (): Promise<Language> => {
  const locale = await getLocale();
  return isLanguage(locale) ? locale : 'en';
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const entry = await find(props);
  if (!entry) return {};
  const lang = await language();
  return pageMetadata({
    title: entry.term[lang],
    description: entry.summary[lang],
    path: `/guide/${entry.id}`,
    noindex: entry.review === 'needed',
  });
}

export default async function GuideTopicPage(props: Props) {
  const entry = await find(props);
  if (!entry) notFound();
  const t = await getT();
  const lang = await language();
  const date = (value: string) => localWords(formatDate(value), t) ?? '';
  const others = visibleGuide().filter((e) => e.group === entry.group && e.id !== entry.id);
  const calculators = (entry.calculators ?? []).flatMap((slug) => calculatorBySlug(slug) ?? []);

  const linkList = (links: GuideSource[]) =>
    links.map((link, i) => (
      <span key={link.url}>
        {i ? '; ' : ''}
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          lang="en"
          className="underline hover:text-primary"
        >
          {link.name}
          <span className="sr-only"> ({t('opens in a new tab')})</span>
        </a>
      </span>
    ));

  return (
    <>
      <BackHeader title={t('GIFT City guide')} backHref="/guide" />
      <article className="mx-auto w-full max-w-[760px] px-lg py-md lg:px-8 lg:py-6">
        <Breadcrumbs
          crumbs={[
            { name: t('Home'), path: '/' },
            { name: t('GIFT City guide'), path: '/guide' },
            { name: entry.term[lang] },
          ]}
        />
        <h1 className="text-headline-lg text-on-surface lg:mt-md">{entry.term[lang]}</h1>
        <p className="text-body-lg mt-sm text-on-surface-variant">{entry.summary[lang]}</p>
        {entry.review ? (
          <p className="mt-md border-l-4 border-outline pl-md text-body-md text-on-surface">
            {entry.review === 'needed'
              ? t('Not yet reviewed by a qualified professional. Hidden on the live site.')
              : t('General information, not advice. Reviewed by {name} on {date}.', {
                  name: entry.review.by,
                  date: date(entry.review.on),
                })}
          </p>
        ) : null}

        <GuideBody body={entry.body[lang]} />

        {calculators.length ? (
          <section className="mt-xl" aria-labelledby="calculators">
            <h2 id="calculators" className="text-title-lg text-on-surface">
              {t('Calculators')}
            </h2>
            <LinkRows className="mt-sm">
              {calculators.map((c) => (
                <LinkRow
                  key={c.slug}
                  href={`/calculators/${c.slug}`}
                  icon={<CalculatorIcon slug={c.slug} />}
                  title={t(c.title)}
                  detail={t(c.about)}
                />
              ))}
            </LinkRows>
          </section>
        ) : null}

        <footer className="mt-xl border-t border-outline-variant pt-md text-body-sm text-on-surface-variant">
          {entry.links?.length ? (
            <p>
              {t('Official websites')}: {linkList(entry.links)}
            </p>
          ) : null}
          <p className="mt-sm">
            {entry.sources.length ? (
              <>
                {t('Source')}: {linkList(entry.sources)}
                {' · '}
              </>
            ) : null}
            {t('as of {date}', { date: date(entry.asOf) })}
          </p>
        </footer>

        {others.length ? (
          <nav className="mt-xl" aria-labelledby="more">
            <h2 id="more" className="text-title-lg text-on-surface">
              {GUIDE_GROUPS[entry.group][lang]}
            </h2>
            <LinkRows className="mt-sm">
              {others.map((e) => (
                <LinkRow key={e.id} href={`/guide/${e.id}`} title={e.term[lang]} />
              ))}
            </LinkRows>
          </nav>
        ) : null}
      </article>
    </>
  );
}
