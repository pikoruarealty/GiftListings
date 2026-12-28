import { projectPageMode } from '@/lib/rules/mode';
import type { Mode, ProjectSummary } from '@/data/types';
import { PlaceText, SizeText, WhenText } from './project-facts';
import { ProjectImage } from './project-image';
import { ProjectLink } from './project-link';
import { ProjectPrice } from './project-price';

/** Compact row for short lists: a thumbnail, then the same facts as the card. */
export function ProjectRow({ project, mode }: { project: ProjectSummary; mode?: Mode }) {
  const side = mode ?? projectPageMode(project.projectType);
  return (
    <ProjectLink
      slug={project.slug}
      mode={mode}
      className="group flex items-center gap-lg border-b border-outline-variant py-md"
    >
      <ProjectImage
        media={project.heroImage}
        alt={project.name}
        sizes="112px"
        small
        className="w-[112px] shrink-0 rounded-md"
      />
      <div className="min-w-0 flex-1 text-body-sm text-on-surface-variant">
        <h3 className="truncate text-title-lg text-on-surface group-hover:text-primary">
          {project.name}
        </h3>
        <p className="truncate">
          <PlaceText project={project} mode={side} />, <WhenText project={project} />
        </p>
        <SizeText project={project} />
        <ProjectPrice project={project} mode={side} />
      </div>
    </ProjectLink>
  );
}
