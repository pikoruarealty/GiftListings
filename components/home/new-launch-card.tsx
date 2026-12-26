import { formatMonthYear } from '@/lib/format';
import { CallLink } from '@/components/project/contact-links';
import { ReraBadge } from '@/components/ui/rera-badge';
import { Stamp } from '@/components/ui/stamp';
import { ProjectImage } from '@/components/ui/project-image';
import { ProjectLink } from '@/components/ui/project-link';
import { SaveButton } from '@/components/ui/save-button';
import type { Mode, ProjectSummary } from '@/data/types';
import { unitTypesText } from '@/lib/project';
import { MoneyRange } from '@/components/ui/money';
import { CARD_HOVER } from '@/components/ui/card-hover';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';

/** Photo card with the details overlaid on a dark scrim, as in the design. */
export function NewLaunchCard({ project, mode }: { project: ProjectSummary; mode: Mode }) {
  const t = useT();
  const possession = localWords(formatMonthYear(project.possessionDate), t);
  return (
    <article
      className={cn(
        'relative w-[85%] shrink-0 overflow-hidden rounded-md border border-outline-variant bg-surface-container-lowest only:w-full lg:w-auto lg:rounded-xl',
        CARD_HOVER,
      )}
    >
      <span className="absolute top-sm left-sm z-10 rounded-sm bg-primary px-sm py-0.5 text-label-sm text-on-primary">
        {t('New launch')}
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
        {project.certified ? (
          <Stamp
            kind="certified"
            className="pointer-events-none absolute top-[52px] right-sm size-[64px]"
          />
        ) : null}
        <div className="on-dark pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-xs p-md text-on-primary">
          <p className="text-title-md tabular-nums">
            <MoneyRange min={project.priceMinInr} max={project.priceMaxInr} />
          </p>
          <div className="flex items-center gap-xs">
            <h3 className="truncate text-title-lg">{project.name}</h3>
            <ReraBadge registrationNo={project.reraRegistrationNo} />
          </div>
          <p className="truncate text-body-sm opacity-90">
            {t('by {name}', { name: project.developer.name })}
          </p>
          <p className="truncate text-body-sm opacity-90">
            {unitTypesText(project.unitTypes, t)} ·{' '}
            {t('Block {block}, Zone {zone}', {
              block: project.block.blockNo,
              zone: project.block.zoneNo,
            })}
            {possession ? ` · ${possession}` : ''}
          </p>
          <div className="pointer-events-auto pt-xs">
            <CallLink
              project={project.slug}
              accessibleName={t('Call about {name}', { name: project.name })}
              className="border-transparent"
            />
          </div>
        </div>
      </div>
    </article>
  );
}
