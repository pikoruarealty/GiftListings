// MOCK-DATA: UI kit review page with sample content. Remove before launch.
import type { Metadata } from 'next';
import { getProjectRepository } from '@/data';
import { BackHeader } from '@/components/layout/back-header';
import { Badge } from '@/components/ui/badge';
import { LinkButton } from '@/components/ui/button';
import { ProjectCard } from '@/components/ui/project-card';
import { ProjectCardSkeleton } from '@/components/ui/skeleton';
import { RegZoneBadge } from '@/components/ui/reg-zone-badge';
import { SectionBand, SectionHeading } from '@/components/ui/section-band';
import { EmptyState } from '@/components/ui/empty-state';
import { regZoneTag } from '@/lib/rules';
import { KitInteractive } from './kit-interactive';

export const metadata: Metadata = {
  title: 'Component kit',
  robots: { index: false, follow: false },
};

/** Internal review page for the shared component set. Not linked anywhere; noindex. */
export default async function KitPage() {
  const repo = getProjectRepository();
  const commercial = (await repo.list({ mode: 'commercial', pageSize: 6 })).items;
  const residential = (await repo.list({ mode: 'residential', pageSize: 2 })).items;
  const ifsc = commercial.find((p) => p.slug === 'meridian-ifsc-tower')!;
  const court = commercial.find((p) => p.slug === 'vantage-central-court')!;
  const hub = commercial.find((p) => p.slug === 'vantage-business-hub')!;

  return (
    <>
      <BackHeader title="Component kit" backHref="/" />
      <SectionBand tone="white">
        <h1 className="text-headline-lg text-on-surface">Component kit</h1>
        <p className="text-body-md text-on-surface-variant">
          Internal review of the shared UI set.
        </p>
      </SectionBand>

      <SectionBand>
        <SectionHeading title="Buttons" />
        <div className="flex flex-wrap gap-sm">
          <LinkButton href="#">Primary</LinkButton>
          <LinkButton href="#" variant="secondary">
            Secondary
          </LinkButton>
          <LinkButton href="#" variant="tertiary">
            Tertiary
          </LinkButton>
          <LinkButton href="#" variant="whatsapp">
            WhatsApp
          </LinkButton>
          <LinkButton href="#" size="lg">
            Large
          </LinkButton>
        </div>
      </SectionBand>

      <SectionBand tone="warm">
        <SectionHeading
          title="Badges and zone tags"
          description="SEZ/DTA always shows its confidence; hidden in Residential mode."
        />
        <div className="flex flex-wrap gap-sm">
          <Badge>Neutral</Badge>
          <Badge tone="primary">Primary</Badge>
          <Badge tone="positive">Positive</Badge>
          <Badge tone="caution">Caution</Badge>
          <RegZoneBadge tag={regZoneTag(ifsc.regZone, ifsc.projectType, 'commercial')} />
          <RegZoneBadge tag={regZoneTag(court.regZone, court.projectType, 'commercial')} />
          <RegZoneBadge tag={regZoneTag(hub.regZone, hub.projectType, 'commercial')} />
        </div>
        <p className="text-label-md text-on-surface-variant">
          Residential mode on a mixed project renders nothing:{' '}
          {String(regZoneTag(court.regZone, court.projectType, 'residential'))}
        </p>
      </SectionBand>

      <SectionBand tone="tint">
        <SectionHeading title="Interactive" description="Chips, fields, area unit and sheet." />
        <KitInteractive />
      </SectionBand>

      <SectionBand>
        <SectionHeading title="Project cards" href="/listings" />
        <div className="grid gap-md lg:grid-cols-3">
          <ProjectCard project={residential[0]} mode="residential" />
          <ProjectCard project={ifsc} mode="commercial" />
          <ProjectCard project={hub} mode="commercial" />
        </div>
        <div className="grid gap-md lg:grid-cols-2">
          <ProjectCard project={residential[1]} mode="residential" variant="row" />
          <ProjectCard project={court} mode="commercial" variant="row" />
        </div>
      </SectionBand>

      <SectionBand tone="white">
        <SectionHeading title="Loading and empty states" />
        <div className="grid gap-md lg:grid-cols-3">
          <ProjectCardSkeleton />
          <EmptyState
            title="No projects found"
            description="Try a different search or clear the filters."
            className="lg:col-span-2"
          />
        </div>
      </SectionBand>
    </>
  );
}
