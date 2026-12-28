import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CalculatorScreen } from '@/components/calculators/calculator';
import { BackHeader } from '@/components/layout/back-header';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { ProjectLink } from '@/components/ui/project-link';
import { getProjectRepository } from '@/data';
import { getCalcRates } from '@/data/calc-rates';
import { getT } from '@/i18n/server';
import { calculatorBySlug } from '@/lib/calc';
import { prefillFrom } from '@/lib/calc/prefill';
import { pageMetadata } from '@/lib/seo/metadata';

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ project?: string; unit?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const calculator = calculatorBySlug((await params).slug);
  if (!calculator) return {};
  return pageMetadata({
    title: calculator.title,
    description: calculator.about,
    path: `/calculators/${calculator.slug}`,
  });
}

export default async function CalculatorPage({ params, searchParams }: Props) {
  const calculator = calculatorBySlug((await params).slug);
  if (!calculator) notFound();
  const query = await searchParams;
  const [t, rates, project] = await Promise.all([
    getT(),
    getCalcRates(),
    typeof query.project === 'string'
      ? getProjectRepository().getBySlug(query.project)
      : Promise.resolve(null),
  ]);
  const title = t(calculator.title);

  return (
    <>
      <BackHeader title={title} backHref="/calculators" />
      <div className="mx-auto w-full max-w-[1280px] px-5 pt-lg pb-16 lg:px-8 lg:pt-6 lg:pb-24">
        <Breadcrumbs
          crumbs={[
            { name: t('Home'), path: '/' },
            { name: t('Calculators'), path: '/calculators' },
            { name: title },
          ]}
        />
        <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only lg:mt-lg">
          {title}
        </h1>
        <p className="mt-sm text-body-md text-on-surface-variant">{t(calculator.about)}</p>
        {project ? (
          <p className="mt-sm text-body-md text-on-surface">
            {t('Figures filled in from')}{' '}
            <ProjectLink slug={project.slug} className="text-primary underline">
              {project.name}
            </ProjectLink>
            . {t('Change any of them.')}
          </p>
        ) : null}
        <CalculatorScreen
          // A different project starts the form again.
          key={`${calculator.slug}:${project?.id ?? ''}:${query.unit ?? ''}`}
          slug={calculator.slug}
          rates={rates}
          prefill={project ? prefillFrom(calculator.slug, project, query.unit) : undefined}
        />
      </div>
    </>
  );
}
