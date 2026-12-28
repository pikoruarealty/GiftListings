import { Clock } from 'lucide-react';
import { MatchLines } from '@/components/listings/match-lines';
import { cn } from '@/lib/utils';
import type { Mode, OfferMode, ProjectSummary } from '@/data/types';
import { Badge } from './badge';
import { DistanceText, PlaceText, SizeText, WhenText } from './project-facts';
import { ProjectImage } from './project-image';
import { ProjectLink } from './project-link';
import { ProjectPrice } from './project-price';
import { SaveButton } from './save-button';
import { Stamp } from './stamp';
import { useT } from '@/i18n/t';

/**
 * The one project card: the photo first, then the name, where it is, what is in it and the price.
 * No frame and no buttons: the whole card is one link (stretched title link) and the project page
 * has the rest. The save button sits above the link. Two groups of text: which building and where, then what it
 * has and costs. `tall` is the Home page's upright photo.
 */
export function ProjectCard({
  project,
  mode,
  offer,
  tall = false,
  priority = false,
  commuteNote = null,
  className,
}: {
  project: ProjectSummary;
  mode: Mode;
  /** Buy, Rent or Lease as filtered. Rent and lease lead with the monthly amount. */
  offer?: OfferMode;
  tall?: boolean;
  priority?: boolean;
  /** "About 12 min by car to …" when the list was filtered by commute. */
  commuteNote?: string | null;
  className?: string;
}) {
  const t = useT();
  // The stage is on the photo already; only a stage that differs needs saying.
  const points = project.match?.filter((p) => p.ask !== 'stage' || !p.met);
  return (
    <article className={cn('group relative flex h-full min-w-0 flex-col', className)}>
      <div className="relative">
        <ProjectImage
          media={project.heroImage}
          alt={`${project.name}, ${project.block.name}`}
          ratio={tall ? '4 / 5' : '4 / 3'}
          // An upright crop shows about half of a wide photo, so it needs twice the width.
          sizes={
            tall
              ? '(min-width: 1024px) 640px, 100vw'
              : '(min-width: 1024px) 300px, (min-width: 640px) 50vw, 100vw'
          }
          priority={priority}
          showImpressionLabel
          className="rounded-lg"
          imageClassName="transition-transform duration-300 ease-out group-hover:scale-[1.025]"
        />
        <Badge tone="overlay" className="absolute top-md left-md">
          <WhenText project={project} />
        </Badge>
        {project.certified ? (
          <Stamp kind="certified" className="absolute bottom-sm left-sm size-[56px]" />
        ) : null}
        <SaveButton
          projectId={project.id}
          projectName={project.name}
          className="absolute top-xs right-xs z-10"
        />
      </div>

      <div className="flex flex-1 flex-col pt-lg text-body-sm text-on-surface-variant">
        <h3 className="mb-xs text-title-lg text-on-surface group-hover:text-primary">
          <ProjectLink
            slug={project.slug}
            mode={mode}
            className="line-clamp-2 rounded-lg after:absolute after:inset-0 after:content-['']"
          >
            {project.name}
          </ProjectLink>
        </h3>
        <p className="truncate">
          <PlaceText project={project} mode={mode} />
        </p>
        <p className="truncate empty:hidden">
          <DistanceText project={project} />
        </p>
        <div className="mt-md">
          {project.unitTypes.length || project.areaMinSqft != null ? (
            <div className="mb-xs">
              <SizeText project={project} />
            </div>
          ) : null}
          <ProjectPrice project={project} mode={mode} offer={offer} />
          {commuteNote ? (
            <p className="mt-sm flex items-start gap-xs text-on-surface">
              <Clock className="mt-[3px] size-4 shrink-0" aria-hidden="true" />
              {t('{journey} (estimate)', { journey: commuteNote })}
            </p>
          ) : null}
          {points ? <MatchLines points={points} /> : null}
        </div>
      </div>
    </article>
  );
}

/** The grid every list of cards uses. */
export const CARD_GRID =
  'grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-12 sm:grid-cols-[repeat(2,minmax(0,1fr))] lg:grid-cols-[repeat(4,minmax(0,1fr))]';

/** Added to the grid where a phone should swipe through a few cards instead of scrolling past. */
export const CARD_SWIPE =
  'max-sm:relative max-sm:-mx-5 max-sm:no-scrollbar max-sm:flex max-sm:snap-x max-sm:snap-mandatory max-sm:scroll-px-5 max-sm:gap-lg max-sm:overflow-x-auto max-sm:px-5 max-sm:[&>*]:w-[78vw] max-sm:[&>*]:h-auto max-sm:[&>*]:shrink-0 max-sm:[&>*]:snap-start';
