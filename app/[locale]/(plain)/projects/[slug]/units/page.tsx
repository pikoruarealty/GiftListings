import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { getInventoryRepository, getProjectRepository } from '@/data';
import { crmAdvisor } from '@/data/crm/reads';
import { BookedBar } from '@/components/inventory/booked-bar';
import { FiledLine } from '@/components/inventory/filed-line';
import { UnitViewer } from '@/components/inventory/unit-viewer';
import { UnitsNote } from '@/components/inventory/units-note';
import { HOME_ELIGIBILITY, HOME_TENURE } from '@/lib/config/gift-city';
import { inMode, USE_OF } from '@/lib/inventory';
import { parseInventoryParams } from '@/lib/inventory-params';
import type { RawParams } from '@/lib/listings-params';
import { Link } from '@/i18n/navigation';
import { getT } from '@/i18n/server';
import type { Mode } from '@/data/types';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<RawParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = await getProjectRepository().getBySlug((await params).slug);
  return project
    ? { title: `Units at ${project.name}`, robots: { index: false, follow: true } }
    : {};
}

export default async function ProjectUnitsPage({ params, searchParams }: Props) {
  const project = await getProjectRepository().getBySlug((await params).slug);
  if (!project) notFound();
  const [counts, fromCrm, raw, t] = await Promise.all([
    getInventoryRepository().getCounts(project.id),
    crmAdvisor(project.slug),
    searchParams,
    getT(),
  ]);
  if (!counts) notFound();
  const query = parseInventoryParams(raw);
  // The side asked for, or the only one the project has.
  const has = (mode: Mode) =>
    counts.bands.some((b) => (b.use === 'home') === (mode === 'residential'));
  const mode: Mode = has(query.mode)
    ? query.mode
    : query.mode === 'residential'
      ? 'commercial'
      : 'residential';
  const advisor = fromCrm ? { ...fromCrm, photoUrl: null } : project.advisor;
  const homes = project.configurations.some((c) => inMode(c.unitKind, 'residential')) ||
    counts.bands.some((b) => b.use === USE_OF.apartment);

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-lg px-5 pt-lg pb-16 lg:px-8 lg:pt-8 lg:pb-24">
      <div className="flex flex-col gap-xs">
        <Link
          href={`/projects/${project.slug}`}
          className="inline-flex min-h-[44px] items-center gap-xs self-start text-label-lg text-primary hover:underline"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          {project.name}
        </Link>
        <h1 className="text-headline-lg text-on-surface">
          {t('Units at {name}', { name: project.name })}
        </h1>
        <div className="max-w-[28rem] py-sm">
          <BookedBar booked={counts.booked} total={counts.total} />
        </div>
        <FiledLine filedOn={counts.filedOn} checkedOn={counts.checkedOn} old={counts.old} />
        {homes && mode === 'residential' ? (
          <p className="text-body-sm text-on-surface-variant">
            {t('Tenure')}: {t(HOME_TENURE)} · {t('Who can live here')}: {t(HOME_ELIGIBILITY)}
          </p>
        ) : null}
      </div>

      <UnitViewer
        project={{ id: project.id, slug: project.slug, name: project.name }}
        advisor={advisor}
        query={{ ...query, mode }}
      />
      <UnitsNote />
    </div>
  );
}
