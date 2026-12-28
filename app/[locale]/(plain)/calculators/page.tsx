import type { Metadata } from 'next';
import { BackHeader } from '@/components/layout/back-header';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { LinkRow, LinkSection } from '@/components/ui/link-rows';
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
      <div className="mx-auto w-full max-w-[1280px] px-5 pt-lg pb-16 lg:px-8 lg:pt-6 lg:pb-24">
        <Breadcrumbs crumbs={[{ name: t('Home'), path: '/' }, { name: t('Calculators') }]} />
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only lg:mt-lg">
          {t('Calculators')}
        </h1>
        <p className="mt-sm text-body-md text-on-surface-variant">
          {t('Worked out as you type. Nothing you enter is sent or stored.')}
        </p>
        {groups.map((group) => (
          <LinkSection key={group} id={`group-${group}`} title={t(CALCULATOR_GROUPS[group])}>
            {CALCULATORS.filter((c) => c.group === group).map((c) => (
              <LinkRow
                key={c.slug}
                href={`/calculators/${c.slug}`}
                icon={<CalculatorIcon slug={c.slug} />}
                title={t(c.title)}
                detail={t(c.about)}
              />
            ))}
          </LinkSection>
        ))}
      </div>
    </>
  );
}
