import type { Metadata } from 'next';
import { BackHeader } from '@/components/layout/back-header';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { LinkRow } from '@/components/ui/link-rows';
import { getT } from '@/i18n/server';
import { CALCULATORS, CALCULATOR_GROUPS } from '@/lib/calc';
import type { Calculator } from '@/lib/calc/types';
import { pageMetadata } from '@/lib/seo/metadata';
import { CalculatorIcon } from '@/components/calculators/icon';

export const generateMetadata = (): Promise<Metadata> =>
  pageMetadata({
    title: 'Property calculators',
    description:
      'Full price sheet with taxes, home loan EMI, affordability, buy or rent, lease cost and more, for GIFT City property.',
    path: '/calculators',
  });

export default async function CalculatorsPage() {
  const t = await getT();
  const groups = Object.keys(CALCULATOR_GROUPS) as Calculator['group'][];
  return (
    <>
      <BackHeader title={t('Calculators')} backHref="/" />
      <div className="mx-auto w-full max-w-[960px] px-lg py-md lg:px-8 lg:py-6">
        <Breadcrumbs crumbs={[{ name: t('Home'), path: '/' }, { name: t('Calculators') }]} />
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only lg:mt-md">
          {t('Calculators')}
        </h1>
        {groups.map((group) => (
          <section key={group} className="mt-lg" aria-labelledby={`group-${group}`}>
            <h2 id={`group-${group}`} className="text-headline-md text-on-surface">
              {t(CALCULATOR_GROUPS[group])}
            </h2>
            <ul className="mt-sm grid divide-y divide-outline-variant border-y border-outline-variant bg-surface-container-lowest lg:grid-cols-2 lg:divide-y-0 lg:rounded-lg lg:border">
              {CALCULATORS.filter((c) => c.group === group).map((c) => (
                <LinkRow
                  key={c.slug}
                  href={`/calculators/${c.slug}`}
                  icon={<CalculatorIcon slug={c.slug} />}
                  title={t(c.title)}
                  detail={t(c.about)}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
