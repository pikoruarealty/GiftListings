'use client';

import { Trash2 } from 'lucide-react';
import { useDevice } from '@/components/providers/device-provider';
import { Button } from '@/components/ui/button';
import { ProjectRow } from '@/components/ui/project-row';
import { Skeleton } from '@/components/ui/skeleton';
import { useHydrated } from '@/hooks/use-hydrated';
import { useProjectSummaries } from '@/hooks/use-project-summaries';
import { projectPageMode } from '@/lib/rules';
import { useT } from '@/i18n/t';

export function RecentlyViewed() {
  const t = useT();
  const hydrated = useHydrated();
  const { recentIds, store } = useDevice();
  const { projects, loading, failed } = useProjectSummaries(recentIds);

  return (
    <section aria-labelledby="recent-title" className="flex flex-col gap-md">
      <div className="flex min-h-[44px] items-center justify-between gap-sm">
        <h2 id="recent-title" className="flex items-baseline gap-sm text-headline-md">
          {t('Recently viewed')}
          {projects.length ? (
            <span className="text-label-md text-on-surface-variant">{projects.length}</span>
          ) : null}
        </h2>
        {projects.length ? (
          <Button variant="tertiary" className="px-sm" onClick={() => store.clearRecent()}>
            <Trash2 className="size-4" aria-hidden="true" />
            {t('Clear')}
          </Button>
        ) : null}
      </div>
      {!hydrated || (loading && !projects.length) ? (
        <Skeleton className="h-[106px]" />
      ) : failed ? (
        <p className="text-body-md text-on-surface-variant">
          {t('These could not load. Reload to retry.')}
        </p>
      ) : projects.length ? (
        <ul className="grid border-t border-outline-variant lg:grid-cols-2 lg:gap-x-12">
          {projects.map((p) => (
            <li key={p.id} className="min-w-0">
              <ProjectRow project={p} mode={projectPageMode(p.projectType)} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body-md text-on-surface-variant">
          {t('Projects you open will show here.')}
        </p>
      )}
    </section>
  );
}
