import type { Metadata } from 'next';
import { AdSlot } from '@/components/ads/ad-slot';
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
  const asOf = t('as of {date}', { date: date(entry.asOf) });
  const others = visibleGuide().filter((e) => e.group === entry.group && e.id !== entry.id);
  const calculators = (entry.calculators ?? []).flatMap((slug) => calculatorBySlug(slug) ?? []);

  const linkList = (title: string, links: GuideSource[]) => (
    <div>
      <h2 className="text-title-sm text-on-surface">{title}</h2>
      <ul className="mt-xs flex flex-col items-start text-body-sm text-on-surface-variant">
        {links.map((link) => (
          <li key={link.url}>
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              lang="en"
              className="inline-block py-xs underline hover:text-primary"
            >
              {link.name}
              <span className="sr-only"> ({t('opens in a new tab')})</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <>
      <BackHeader title={t('GIFT City guide')} backHref="/guide" />
      <div className="mx-auto w-full max-w-[1280px] px-5 pt-lg pb-16 lg:px-8 lg:pt-6 lg:pb-24">
        <Breadcrumbs
          crumbs={[
            { name: t('Home'), path: '/' },
            { name: t('GIFT City guide'), path: '/guide' },
            { name: entry.term[lang] },
          ]}
        />
        <div className="grid gap-12 lg:grid-cols-[minmax(0,720px)_320px] lg:justify-between">
          <article className="min-w-0">
            <h1 className="text-headline-lg text-on-surface lg:mt-lg">{entry.term[lang]}</h1>
            <p className="mt-sm text-title-md font-normal text-on-surface-variant">
              {entry.summary[lang]}
            </p>
            {entry.review ? (
              <p className="mt-lg rounded-md bg-surface-container-low px-lg py-md text-body-sm text-on-surface">
                {entry.review === 'needed'
                  ? t('Not yet reviewed by a qualified professional. Hidden on the live site.')
                  : t('General information, not advice. Reviewed by {name} on {date}.', {
                      name: entry.review.by,
                      date: date(entry.review.on),
                    })}
              </p>
            ) : null}

            <GuideBody body={entry.body[lang]} />

            <footer className="mt-12 flex flex-col gap-lg border-t border-outline-variant pt-xl">
              {entry.links?.length ? linkList(t('Official websites'), entry.links) : null}
              {entry.sources.length ? (
                linkList(`${t('Source')}, ${asOf}`, entry.sources)
              ) : (
                <p className="text-body-sm text-on-surface-variant">{asOf}</p>
              )}
            </footer>
            <AdSlot place="guide" className="mt-12" />
          </article>

          {/* What to read or work out next: beside the article on desktop, after it on phones. */}
          <aside className="flex flex-col gap-10 lg:mt-lg">
            {calculators.length ? (
              <section aria-labelledby="calculators">
                <h2 id="calculators" className="text-title-md text-on-surface">
                  {t('Calculators')}
                </h2>
                <LinkRows className="mx-0 mt-md">
                  {calculators.map((c) => (
                    <LinkRow
                      key={c.slug}
                      href={`/calculators/${c.slug}`}
                      icon={<CalculatorIcon slug={c.slug} />}
                      title={t(c.title)}
                    />
                  ))}
                </LinkRows>
              </section>
            ) : null}
            {others.length ? (
              <nav aria-labelledby="more">
                <h2 id="more" className="text-title-md text-on-surface">
                  {GUIDE_GROUPS[entry.group][lang]}
                </h2>
                <LinkRows className="mx-0 mt-md">
                  {others.map((e) => (
                    <LinkRow key={e.id} href={`/guide/${e.id}`} title={e.term[lang]} />
                  ))}
                </LinkRows>
              </nav>
            ) : null}
          </aside>
        </div>
      </div>
    </>
  );
}
