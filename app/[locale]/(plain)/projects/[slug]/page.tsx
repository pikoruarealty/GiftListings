import type { Metadata } from 'next';
import { Link } from '@/i18n/navigation';
import { notFound } from 'next/navigation';
import { getDeveloperRepository, getInventoryRepository, getProjectRepository } from '@/data';
import { crmAdvisor, crmVisitSlots } from '@/data/crm/reads';
import { readProjectUpdates } from '@/data/updates/page';
import { BookingSection } from '@/components/project/booking-section';
import {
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
import { ActionBar, PricePanel, SideCard } from '@/components/project/price-panel';
import {
  ProjectHeader,
  ProjectZoneBadge,
  ShareButton,
  TrackRecent,
} from '@/components/project/project-actions';
import { SourceMark } from '@/components/project/source-mark';
import { ProjectHero } from '@/components/project/project-hero';
import { RatesSection } from '@/components/project/rates-section';
import { SectionNav, type SectionLink } from '@/components/project/section-nav';
import { UnitsSection } from '@/components/project/units-section';
import { UpdatesSection } from '@/components/project/updates-section';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { JsonLd } from '@/components/seo/json-ld';
import { Badge } from '@/components/ui/badge';
import { SaveButton } from '@/components/ui/save-button';
import { Stamp } from '@/components/ui/stamp';
import { projectPageMode, STAGE_LABEL } from '@/lib/rules';
import { CERTIFIED_NAME } from '@/lib/rules/certified';
import { asOf } from '@/lib/rules/sources';
import { faqJsonLd } from '@/lib/seo/jsonld';
import { followChannels } from '@/lib/updates/config';
import { pageMetadata } from '@/lib/seo/metadata';
import { getT } from '@/i18n/server';
import { listedUnits, unitChoice } from '@/lib/project';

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
  const [developer, similar, crmSlots, fromCrm, updates, booking, figures] = await Promise.all([
    getDeveloperRepository().getBySlug(project.developer.slug),
    getProjectRepository().listRelated(project.id, 4),
    crmVisitSlots(),
    crmAdvisor(project.slug),
    readProjectUpdates(project.id),
    getInventoryRepository().getCounts(project.id),
    getInventoryRepository().getSales(project.id),
  ]);
  const channels = followChannels();
  const hasUpdates = updates.length > 0 || channels.whatsapp || channels.email;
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
    project.configurations.length > 0 && { id: 'units', label: 'Units' },
    booking != null && { id: 'booking', label: 'Booking' },
    figures.length > 0 && { id: 'rates', label: 'Sale rates' },
    hasUpdates && { id: 'updates', label: 'Updates' },
    { id: 'location', label: 'Location' },
    project.amenities.length > 0 && { id: 'amenities', label: 'Amenities' },
    project.towers.length > 0 && { id: 'towers', label: 'Towers' },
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
      units={listedUnits(project.configurations, new Set(floorPlans.map((m) => m.id))).listed.map(
        (c) => ({ id: c.id, label: unitChoice(c, t) }),
      )}
      crmSlots={crmSlots}
    >
      <TrackRecent projectId={project.id} />
      <ProjectHeader projectId={project.id} name={project.name} />

      <div className="mx-auto w-full max-w-[1280px] lg:px-8 lg:pt-6">
        <Breadcrumbs
          crumbs={[
            { name: t('Home'), path: '/' },
            { name: t('Listings'), path: `/listings?mode=${mode}` },
            { name: project.name },
          ]}
        />

        {/* Desktop: name above the photos. Phones: photos first, full width. */}
        <div className="flex flex-col-reverse lg:mt-lg lg:flex-col lg:gap-xl">
          <div className="flex items-start justify-between gap-lg px-5 pt-xl pb-lg lg:items-center lg:p-0">
            <div className="min-w-0">
              <h1 id="project-name" className="text-headline-lg text-on-surface">
                {project.name}
              </h1>
              <p className="mt-sm text-body-md text-on-surface-variant">
                <Link
                  href={`/developers/${project.developer.slug}`}
                  className="text-on-surface underline decoration-control underline-offset-4 hover:text-primary hover:decoration-primary"
                >
                  {project.developer.name}
                </Link>
                <span className="block lg:mt-xs">
                  {blockName}, {t('GIFT City')}, {t('Gandhinagar')}
                </span>
              </p>
              <div className="mt-md flex flex-wrap items-center gap-sm">
                <Badge>{t(STAGE_LABEL[project.stage])}</Badge>
                <ProjectZoneBadge regZone={project.regZone} projectType={project.projectType} />
                <SourceMark project={project} />
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-sm max-lg:flex-col">
              {project.certified ? (
                <Link
                  href="/certified"
                  aria-label={t('What {name} means', { name: t(CERTIFIED_NAME) })}
                  className="rounded-full"
                >
                  <Stamp kind="certified" className="size-[64px]" />
                </Link>
              ) : null}
              {project.reraRegistrationNo ? <Stamp kind="rera" className="size-[64px]" /> : null}
              <div className="hidden lg:-mr-md lg:ml-sm lg:flex">
                <ShareButton title={project.name} />
                <SaveButton projectId={project.id} projectName={project.name} tone="plain" />
              </div>
            </div>
          </div>
          <ProjectHero photos={photos} slug={project.slug} mode={mode} />
        </div>

        <div className="lg:mt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-16">
          <div className="min-w-0">
            <div className="px-5 lg:px-0">
              <PricePanel project={project} />
            </div>
            <SectionNav sections={sections.filter((s): s is SectionLink => !!s)} />
            <div className="px-5 lg:px-0">
              <OverviewSection project={project} />
              {project.highlights.length ? (
                <HighlightsSection highlights={project.highlights} />
              ) : null}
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
              {booking ? <BookingSection slug={project.slug} counts={booking} /> : null}
              {figures.length ? (
                <RatesSection figures={figures} registrations={project.reraRegistrations} />
              ) : null}
              {hasUpdates ? (
                <UpdatesSection
                  project={{ slug: project.slug, name: project.name }}
                  updates={updates}
                  channels={channels}
                />
              ) : null}
              <LocationSection project={project} />
              {project.amenities.length ? <AmenitiesSection project={project} /> : null}
              {project.towers.length ? <TowersSection project={project} /> : null}
              {hasDocuments ? <PaymentSection project={project} /> : null}
              {developer ? <DeveloperSection developer={developer} /> : null}
              {project.faqs.length ? <FaqSection faqs={project.faqs} /> : null}
            </div>
          </div>
          <SideCard project={project} message={message} advisor={advisor} />
        </div>

        {similar.length ? (
          <div className="border-t border-outline-variant px-5 lg:px-0">
            <SimilarSection projects={similar} mode={mode} />
          </div>
        ) : null}
      </div>

      <ActionBar message={message} advisor={advisor} />
      {project.faqs.length ? <JsonLd data={faqJsonLd(project.faqs)} /> : null}
    </LeadProvider>
  );
}
