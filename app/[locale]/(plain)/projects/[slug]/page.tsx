import type { Metadata } from 'next';
import { Link } from '@/i18n/navigation';
import { notFound } from 'next/navigation';
import { Building2, MapPin } from 'lucide-react';
import { getDeveloperRepository, getProjectRepository } from '@/data';
import { crmAdvisor, crmVisitSlots } from '@/data/crm/reads';
import {
  ClosingSection,
  DeveloperSection,
  FaqSection,
  PaymentSection,
  SimilarSection,
} from '@/components/project/closing-sections';
import {
  AmenitiesSection,
  HighlightsSection,
  LocationSection,
  OverviewSection,
  TowersSection,
} from '@/components/project/info-sections';
import { LeadProvider } from '@/components/project/lead-button';
import { ActionBar, SideCard, SummaryCard } from '@/components/project/price-panel';
import {
  ProjectHeader,
  ProjectZoneBadge,
  ShareButton,
  TrackRecent,
} from '@/components/project/project-actions';
import { SourceMark } from '@/components/project/source-mark';
import { ProjectHero } from '@/components/project/project-hero';
import { SectionNav, type SectionLink } from '@/components/project/section-nav';
import { UnitsSection } from '@/components/project/units-section';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { JsonLd } from '@/components/seo/json-ld';
import { Badge } from '@/components/ui/badge';
import { SaveButton } from '@/components/ui/save-button';
import { Stamp } from '@/components/ui/stamp';
import { projectPageMode, STAGE_LABEL } from '@/lib/rules';
import { CERTIFIED_NAME } from '@/lib/rules/certified';
import { asOf } from '@/lib/rules/sources';
import { faqJsonLd } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';
import { getT } from '@/i18n/server';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = await getProjectRepository().getBySlug((await params).slug);
  if (!project) return {};
  return pageMetadata({
    title: project.seoTitle ?? `${project.name}, ${project.block.name}`,
    description:
      project.seoDescription ??
      `${project.name} by ${project.developer.name} in ${project.block.name}, GIFT City.`,
    path: `/projects/${project.slug}`,
  });
}

// No tab bar here: this lives in the (plain) route group. Sections run from the project
// (outside) to the units (inside).
export default async function ProjectPage({ params }: Props) {
  const project = await getProjectRepository().getBySlug((await params).slug);
  if (!project) notFound();
  const [developer, similar, crmSlots, fromCrm] = await Promise.all([
    getDeveloperRepository().getBySlug(project.developer.slug),
    getProjectRepository().listRelated(project.id, 3),
    crmVisitSlots(),
    crmAdvisor(project.slug),
  ]);
  // The advisor PIKORUA chose in the CRM, else the one in lib/config/site.
  const advisor = fromCrm ? { ...fromCrm, photoUrl: null } : project.advisor;

  const t = await getT();
  const blockName = t('Block {block}, Zone {zone}', {
    block: project.block.blockNo,
    zone: project.block.zoneNo,
  });
  const mode = projectPageMode(project.projectType);
  const photos = project.media.filter((m) => m.kind === 'photo');
  const floorPlans = project.media.filter((m) => m.kind === 'floor_plan');
  const message = t('Hi, I am interested in {name}, {place}.', {
    name: project.name,
    place: blockName,
  });
  const hasDocuments =
    project.paymentPlans.length + project.documents.length + project.reraRegistrations.length > 0;

  const sections: (SectionLink | false)[] = [
    { id: 'overview', label: 'Overview' },
    project.highlights.length > 0 && { id: 'highlights', label: 'Highlights' },
    { id: 'location', label: 'Location' },
    project.towers.length > 0 && { id: 'towers', label: 'Towers' },
    project.amenities.length > 0 && { id: 'amenities', label: 'Amenities' },
    project.configurations.length > 0 && { id: 'units', label: 'Units' },
    hasDocuments && {
      id: 'payment',
      label: project.paymentPlans.length ? 'Payment' : 'Documents',
    },
    developer != null && { id: 'developer', label: 'Developer' },
    project.faqs.length > 0 && { id: 'faqs', label: 'FAQs' },
  ];

  return (
    <LeadProvider
      project={{ id: project.id, slug: project.slug, name: project.name }}
      units={project.configurations.map((c) => ({ id: c.id, label: c.label }))}
      crmSlots={crmSlots}
    >
      <TrackRecent projectId={project.id} />
      <ProjectHeader projectId={project.id} name={project.name} />

      <div className="mx-auto flex w-full max-w-[1280px] flex-col lg:gap-lg lg:px-8 lg:py-lg">
        <Breadcrumbs
          crumbs={[
            { name: t('Home'), path: '/' },
            { name: t('Listings'), path: `/listings?mode=${mode}` },
            { name: project.name },
          ]}
        />

        {/* Desktop: name above the photos. Phones: photos first, full width. */}
        <div className="flex flex-col-reverse lg:flex-col lg:gap-lg">
          <div className="flex items-start justify-between gap-md px-lg py-lg lg:p-0">
            <div className="flex min-w-0 flex-col gap-xs">
              <div className="flex flex-wrap items-center gap-xs">
                <Badge tone="primary">{t(STAGE_LABEL[project.stage])}</Badge>
                <ProjectZoneBadge regZone={project.regZone} projectType={project.projectType} />
                <SourceMark project={project} />
              </div>
              <h1 id="project-name" className="text-headline-lg text-on-surface">
                {project.name}
              </h1>
              <div className="flex flex-wrap items-center gap-x-lg text-body-md text-on-surface-variant">
                <p className="flex items-center gap-xs">
                  <MapPin className="size-4 shrink-0" aria-hidden="true" />
                  {blockName}, {t('GIFT City')}, {t('Gandhinagar')}
                </p>
                <Link
                  href={`/developers/${project.developer.slug}`}
                  className="inline-flex min-h-[44px] items-center gap-xs text-label-lg text-primary hover:underline"
                >
                  <Building2 className="size-4 shrink-0" aria-hidden="true" />
                  {project.developer.name}
                </Link>
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-sm lg:flex-row lg:items-center">
              {project.certified ? (
                <Link
                  href="/certified"
                  aria-label={t('What {name} means', { name: t(CERTIFIED_NAME) })}
                  className="rounded-full"
                >
                  <Stamp kind="certified" className="size-[72px] lg:size-[88px]" />
                </Link>
              ) : null}
              {project.reraRegistrationNo ? (
                <Stamp kind="rera" className="size-[72px] lg:size-[88px]" />
              ) : null}
              <div className="hidden lg:flex">
                <ShareButton title={project.name} />
                <SaveButton projectId={project.id} projectName={project.name} tone="plain" />
              </div>
            </div>
          </div>
          <ProjectHero photos={photos} slug={project.slug} mode={mode} />
        </div>

        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-xl">
          <div className="flex min-w-0 flex-col lg:gap-lg">
            <SummaryCard project={project} />
            <SectionNav sections={sections.filter((s): s is SectionLink => !!s)} />
            <OverviewSection project={project} />
            {project.highlights.length ? (
              <HighlightsSection highlights={project.highlights} />
            ) : null}
            <LocationSection project={project} />
            {project.towers.length ? <TowersSection project={project} /> : null}
            {project.amenities.length ? <AmenitiesSection project={project} /> : null}
            {project.configurations.length ? (
              <UnitsSection
                advisor={advisor}
                units={project.configurations}
                floorGroups={project.floorGroups}
                floorPlans={floorPlans}
                totalUnits={project.totalUnits}
                projectName={project.name}
                sizesAsOf={asOf(project.sources, 'sizes')}
                priceAsOf={project.priceAsOf}
              />
            ) : null}
            {hasDocuments ? <PaymentSection project={project} /> : null}
            {developer ? <DeveloperSection developer={developer} /> : null}
            {project.faqs.length ? <FaqSection faqs={project.faqs} /> : null}
            {similar.length ? <SimilarSection projects={similar} mode={mode} /> : null}
            <ClosingSection project={project} />
          </div>
          <SideCard project={project} message={message} advisor={advisor} />
        </div>
      </div>

      <ActionBar message={message} advisor={advisor} />
      {project.faqs.length ? <JsonLd data={faqJsonLd(project.faqs)} /> : null}
    </LeadProvider>
  );
}
