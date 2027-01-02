import type { Metadata } from 'next';
import { Check } from 'lucide-react';
import { getProjectRepository } from '@/data';
import { BackHeader } from '@/components/layout/back-header';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { ProjectCard } from '@/components/ui/project-card';
import { Stamp } from '@/components/ui/stamp';
import { projectPageMode } from '@/lib/rules';
import { CERTIFIED_MEANING, CERTIFIED_NAME, CRITERIA } from '@/lib/rules/certified';
import { pageMetadata } from '@/lib/seo/metadata';
import { getT } from '@/i18n/server';

export const generateMetadata = (): Promise<Metadata> =>
  pageMetadata({
    title: `What ${CERTIFIED_NAME} means`,
    description: 'What a listing needs to carry the GCD Certified stamp, and what the stamps mean.',
    path: '/certified',
  });

async function certifiedProjects() {
  const repo = getProjectRepository();
  const pages = await Promise.all(
    (['residential', 'commercial'] as const).map((mode) => repo.list({ mode, pageSize: 500 })),
  );
  const all = pages.flatMap((p) => p.items).filter((p) => p.certified);
  return [...new Map(all.map((p) => [p.id, p])).values()];
}

export default async function CertifiedPage() {
  const [projects, t] = await Promise.all([certifiedProjects(), getT()]);
  return (
    <>
      <BackHeader title={t(CERTIFIED_NAME)} backHref="/menu" />
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-xl px-5 pt-lg pb-16 *:max-w-[896px] lg:px-8 lg:pt-6 lg:pb-24">
        <Breadcrumbs crumbs={[{ name: t('Home'), path: '/' }, { name: t(CERTIFIED_NAME) }]} />

        <div className="flex items-start justify-between gap-lg">
          <div className="flex min-w-0 flex-col gap-sm">
            <h1 className="sr-only text-headline-lg text-on-surface lg:not-sr-only">
              {t('What {name} means', { name: t(CERTIFIED_NAME) })}
            </h1>
            <p className="max-w-[40rem] text-body-md text-on-surface">{t(CERTIFIED_MEANING)}</p>
            <p className="max-w-[40rem] text-body-md text-on-surface-variant">
              {t(
                'It is worked out from the listing by the same rule for every project, and goes away by itself when something goes out of date. Developers cannot buy it. GiftCityDekho by PIKORUA, which runs this site, receives every enquiry made here.',
              )}
            </p>
          </div>
          <Stamp kind="certified" className="size-[96px] lg:size-[128px]" />
        </div>

        <section aria-labelledby="needs" className="flex flex-col gap-md">
          <h2 id="needs" className="text-headline-md text-on-surface">
            {t('What a listing needs, all of it')}
          </h2>
          <ul className="flex flex-col divide-y divide-outline-variant border-y border-outline-variant">
            {CRITERIA.map((c) => (
              <li key={c.key} className="flex items-start gap-md py-md">
                <Check className="mt-[3px] size-5 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <h3 className="text-title-sm text-on-surface">{t(c.title)}</h3>
                  <p className="text-body-md text-on-surface-variant">{t(c.text)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="rera" className="flex items-start gap-lg">
          <Stamp kind="rera" className="size-[96px]" />
          <div className="flex min-w-0 flex-col gap-xs">
            <h2 id="rera" className="text-headline-md text-on-surface">
              {t('The RERA stamp')}
            </h2>
            <p className="max-w-[40rem] text-body-md text-on-surface-variant">
              {t(
                'The project has a RERA registration number, and its details here are read from GujRERA on the date shown on its page. It is our mark, not the authority’s: RERA does not check or endorse this site. Look the number up on GujRERA before you book.',
              )}
            </p>
          </div>
        </section>

        {projects.length ? (
          <section aria-labelledby="certified" className="flex flex-col gap-md">
            <h2 id="certified" className="text-headline-md text-on-surface">
              {t('Certified projects')}
            </h2>
            <div className="grid gap-md sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((p) => (
                <ProjectCard key={p.id} project={p} mode={projectPageMode(p.projectType)} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </>
  );
}
