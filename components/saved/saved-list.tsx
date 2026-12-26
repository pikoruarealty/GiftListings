'use client';

import { Building2 } from 'lucide-react';
import { useDevice } from '@/components/providers/device-provider';
import { buttonVariants, LinkButton } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ProjectCard } from '@/components/ui/project-card';
import { ProjectCardSkeleton } from '@/components/ui/skeleton';
import { WhatsAppIcon } from '@/components/ui/whatsapp-icon';
import { useHydrated } from '@/hooks/use-hydrated';
import { useProjectSummaries } from '@/hooks/use-project-summaries';
import { projectPageMode } from '@/lib/rules';
import { shortlistMessage, whatsappShareHref } from '@/lib/share';
import type { ProjectSummary } from '@/data/types';
import { useT } from '@/i18n/t';

const GRID = 'grid gap-md sm:grid-cols-2 lg:grid-cols-3';

function ShareShortlist({ projects }: { projects: ProjectSummary[] }) {
  const t = useT();
  // Only rendered after the list has loaded in the browser, so the address is known.
  const href = whatsappShareHref(shortlistMessage(projects, window.location.origin));
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={buttonVariants({
        variant: 'secondary',
        className: 'gap-xs border-positive text-positive hover:bg-positive-container',
      })}
    >
      <WhatsAppIcon className="size-5" />
      {t('Share list')}
      <span className="sr-only"> WhatsApp ({t('opens in a new tab')})</span>
    </a>
  );
}

/** The visitor's shortlist, from this device. A new visitor has nothing in it. */
export function SavedList() {
  const t = useT();
  const hydrated = useHydrated();
  const { savedIds } = useDevice();
  const { projects, loading, failed } = useProjectSummaries(savedIds);

  if (!hydrated || (loading && !projects.length)) {
    return (
      <div className={GRID} aria-busy="true">
        <ProjectCardSkeleton />
        <ProjectCardSkeleton className="hidden sm:block" />
      </div>
    );
  }
  if (failed) {
    return (
      <EmptyState
        title={t('Your saved projects could not load')}
        description={t('Check your connection and reload the page.')}
      />
    );
  }
  if (!projects.length) {
    return (
      <EmptyState
        title={t('Nothing saved yet')}
        description={t(
          'Tap the heart on a project to keep it here. Saved projects stay on this device.',
        )}
        action={
          <LinkButton href="/listings">
            <Building2 className="size-4" aria-hidden="true" />
            {t('Browse projects')}
          </LinkButton>
        }
      />
    );
  }
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <p className="text-body-md text-on-surface-variant">
          {t(
            projects.length === 1
              ? '{count} project saved on this device'
              : '{count} projects saved on this device',
            {
              count: projects.length,
            },
          )}
        </p>
        <ShareShortlist projects={projects} />
      </div>
      <h2 className="sr-only">{t('Saved projects')}</h2>
      <div className={GRID}>
        {projects.map((p, i) => (
          <ProjectCard
            key={p.id}
            project={p}
            mode={projectPageMode(p.projectType)}
            priority={i === 0}
          />
        ))}
      </div>
    </>
  );
}
