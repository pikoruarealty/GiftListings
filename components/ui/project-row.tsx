import { PRICE_ON_REQUEST, formatInrRange } from '@/lib/format';
import type { Mode, ProjectSummary } from '@/data/types';
import { ProjectImage } from './project-image';
import { ProjectLink } from './project-link';

/** Compact row: thumbnail, name, developer and configs, price and block. Used in short lists. */
export function ProjectRow({ project, mode }: { project: ProjectSummary; mode?: Mode }) {
  return (
    <ProjectLink
      slug={project.slug}
      mode={mode}
      className="flex items-center gap-md rounded-md border border-outline-variant bg-surface-container-lowest p-md hover:border-primary"
    >
      <ProjectImage
        media={project.heroImage}
        alt={`${project.name} thumbnail`}
        ratio="1 / 1"
        sizes="80px"
        className="size-20 shrink-0 rounded-lg"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-xs">
        <h3 className="truncate text-title-lg text-on-surface">{project.name}</h3>
        <p className="truncate text-body-sm text-on-surface-variant">
          by {project.developer.name} · {project.configurationLabels.slice(0, 2).join(', ')}
        </p>
        <div className="flex items-center justify-between gap-sm">
          <span className="truncate text-title-md text-on-surface tabular-nums">
            {project.priceMinInr == null
              ? PRICE_ON_REQUEST
              : formatInrRange(project.priceMinInr, project.priceMaxInr)}
          </span>
          <span className="shrink-0 text-label-sm text-on-surface-variant">
            {project.block.name}
          </span>
        </div>
      </div>
    </ProjectLink>
  );
}
