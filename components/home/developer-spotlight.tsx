'use client';

import { ChevronRight } from 'lucide-react';
import { Money } from '@/components/ui/money';
import { PRICE_ON_REQUEST } from '@/lib/format';
import { Link } from '@/i18n/navigation';
import { useState } from 'react';
import { ProjectLink } from '@/components/ui/project-link';
import { cn } from '@/lib/utils';
import type { Mode } from '@/data/types';
import { useT } from '@/i18n/t';

export interface SpotlightDeveloper {
  id: string;
  slug: string;
  name: string;
  monogram: string;
  projectCount: number;
  projects: { slug: string; name: string; priceMinInr: number | null }[];
}

/** Pick a developer, see two of their projects below (a "notch" points at the picked card). */
export function DeveloperSpotlight({
  developers,
  mode,
}: {
  developers: SpotlightDeveloper[];
  mode: Mode;
}) {
  const t = useT();
  const [activeId, setActiveId] = useState(developers[0]?.id);
  const active = developers.find((d) => d.id === activeId) ?? developers[0];
  if (!active) return null;

  return (
    <div>
      <div
        role="radiogroup"
        aria-label={t('Developer')}
        className="relative no-scrollbar flex items-stretch gap-sm overflow-x-auto pb-sm lg:grid lg:grid-cols-3 lg:gap-6 lg:overflow-visible"
      >
        {developers.map((d) => {
          const on = d.id === active.id;
          return (
            <button
              key={d.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setActiveId(d.id)}
              className={cn(
                'relative flex w-48 shrink-0 flex-col gap-xs rounded-lg bg-surface-container-lowest p-md text-left lg:w-auto lg:p-5',
                on
                  ? 'border-2 border-primary'
                  : 'border border-outline-variant hover:border-primary/50',
              )}
            >
              <span
                className={cn(
                  'flex size-9 items-center justify-center rounded-lg text-title-lg',
                  on ? 'bg-primary-tint text-primary' : 'bg-surface-container-low text-on-surface',
                )}
              >
                {d.monogram}
              </span>
              <span className="line-clamp-2 text-title-lg text-on-surface">{d.name}</span>
              <span className="text-body-sm text-on-surface-variant tabular-nums">
                {t(d.projectCount === 1 ? '{count} project' : '{count} projects', {
                  count: d.projectCount,
                })}
              </span>
            </button>
          );
        })}
      </div>

      <div className="relative mt-sm rounded-lg border border-outline-variant bg-surface-container-low p-md lg:p-6">
        <div className="flex flex-col lg:grid lg:grid-cols-2 lg:gap-6">
          {active.projects.map((p, i) => (
            <ProjectLink
              key={p.slug}
              slug={p.slug}
              mode={mode}
              className={cn(
                'flex min-h-[48px] items-center justify-between gap-md py-xs hover:text-primary lg:even:border-l lg:even:border-outline-variant lg:even:pl-xl',
                i < active.projects.length - 1 && 'border-b border-outline-variant lg:border-b-0',
              )}
            >
              <span className="text-title-sm text-on-surface lg:text-title-lg">{p.name}</span>
              <span className="text-title-sm text-primary tabular-nums">
                {p.priceMinInr == null ? (
                  t(PRICE_ON_REQUEST)
                ) : (
                  <>
                    <Money inr={p.priceMinInr} />+
                  </>
                )}
              </span>
            </ProjectLink>
          ))}
        </div>
        <Link
          href={`/developers/${active.slug}`}
          className="mt-sm inline-flex min-h-[44px] items-center text-label-md text-primary hover:underline"
        >
          {t('All projects by {name}', { name: active.name })}
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
