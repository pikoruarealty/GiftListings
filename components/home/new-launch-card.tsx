import { Phone } from 'lucide-react';
import { PRICE_ON_REQUEST, formatInrRange, formatMonthYear } from '@/lib/format';
import { ReraBadge } from '@/components/ui/rera-badge';
import { ProjectImage } from '@/components/ui/project-image';
import { ProjectLink } from '@/components/ui/project-link';
import { SaveButton } from '@/components/ui/save-button';
import type { Mode, ProjectSummary } from '@/data/types';

/** Photo card with the details overlaid on a dark scrim, as in the design. */
export function NewLaunchCard({ project, mode }: { project: ProjectSummary; mode: Mode }) {
  const possession = formatMonthYear(project.possessionDate);
  return (
    <article className="relative w-[85%] shrink-0 overflow-hidden rounded-md border border-outline-variant bg-surface-container-lowest only:w-full lg:w-auto lg:rounded-xl">
      <span className="absolute top-sm left-sm z-10 rounded-sm bg-primary px-sm py-0.5 text-label-sm text-on-primary">
        New launch
      </span>
      <SaveButton
        projectId={project.id}
        projectName={project.name}
        className="absolute top-xs right-xs z-10"
      />
      <div className="relative h-72 w-full">
        <ProjectLink slug={project.slug} mode={mode} className="block size-full">
          <ProjectImage
            fill
            media={project.heroImage}
            alt={project.name}
            sizes="(min-width: 1024px) 600px, 85vw"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-scrim/90 via-scrim/45 to-transparent" />
          <span className="sr-only">{project.name}</span>
        </ProjectLink>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-xs p-md text-on-primary">
          <p className="text-title-md tabular-nums">
            {project.priceMinInr == null
              ? PRICE_ON_REQUEST
              : formatInrRange(project.priceMinInr, project.priceMaxInr)}
          </p>
          <div className="flex items-center gap-xs">
            <h3 className="truncate text-title-lg">{project.name}</h3>
            <ReraBadge registrationNo={project.reraRegistrationNo} />
          </div>
          <p className="truncate text-body-sm opacity-90">by {project.developer.name}</p>
          <p className="truncate text-body-sm opacity-90">
            {project.configurationLabels.join(', ')} · {project.block.name}
            {possession ? ` · ${possession}` : ''}
          </p>
          <div className="pointer-events-auto pt-xs">
            {/* Phase 2B: this becomes a button that opens the lead sheet. */}
            <ProjectLink
              slug={project.slug}
              mode={mode}
              className="inline-flex min-h-[44px] items-center gap-xs rounded-lg bg-surface-container-lowest px-md text-label-lg text-primary"
            >
              <Phone className="size-4" aria-hidden="true" />
              Contact
              <span className="sr-only"> about {project.name}</span>
            </ProjectLink>
          </div>
        </div>
      </div>
    </article>
  );
}
