'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { ArrowUpRight, Check, Info, MessageSquare } from 'lucide-react';
import { useCurrency } from '@/components/providers/currency-provider';
import { useAreaUnit } from '@/components/providers/device-provider';
import { AreaRange } from '@/components/ui/area-text';
import { Button, buttonVariants } from '@/components/ui/button';
import { DistanceText, PlaceText, TypesText, WhenText } from '@/components/ui/project-facts';
import { ProjectImage } from '@/components/ui/project-image';
import { ProjectLink } from '@/components/ui/project-link';
import { ProjectPrice } from '@/components/ui/project-price';
import { SaveButton } from '@/components/ui/save-button';
import { useT } from '@/i18n/t';
import type { MatchPoint, OfferMode, ProjectSummary } from '@/data/types';
import { matchWording } from '@/lib/match/wording';
import { cn } from '@/lib/utils';
import styles from './requirements.module.css';

// The sheet (and the form library behind it) loads the first time it is opened.
const RequestSheet = dynamic(() => import('@/components/project/request-sheet'), { ssr: false });

/** A figure under its name. */
const TERM = 'text-label-lg text-on-surface-variant';
const FIGURE = 'mt-xs text-[24px] leading-8 font-light text-on-surface tabular-nums';

/** What was asked, one to a line: what the building has, then what to check. */
function Answers({ points }: { points: MatchPoint[] }) {
  const t = useT();
  const [unit] = useAreaUnit();
  const { money } = useCurrency();
  const { fits, differs } = matchWording(points, t, money, unit);
  if (!fits.length && !differs.length) return null;
  return (
    <div className="mt-xl border-t border-outline-variant pt-xl">
      {fits.length ? (
        <>
          <p className={TERM}>{t('Matches your search')}</p>
          <ul className="mt-md grid grid-cols-2 gap-x-md gap-y-md text-body-md text-on-surface">
            {fits.map((fit) => (
              <li key={fit} className="flex items-start gap-sm">
                <Check className="mt-[3px] size-4 shrink-0 text-primary" aria-hidden="true" />
                {fit}
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {differs.length ? (
        <ul className="mt-md flex flex-col gap-sm text-body-md text-on-surface-variant">
          {differs.map((difference) => (
            <li key={difference} className="flex items-start gap-sm">
              <Info className="mt-[3px] size-4 shrink-0" aria-hidden="true" />
              <span className="sr-only">{t('To check:')}</span>
              {difference}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/**
 * One building as a wide spread: its picture beside what it has and how it answers. Only the
 * requirements page uses it; every list uses the one project card.
 */
export function Spread({
  project,
  offer,
  flip,
  commuteNote = null,
}: {
  project: ProjectSummary;
  offer?: OfferMode;
  /** Every other spread has its picture on the right. */
  flip: boolean;
  commuteNote?: string | null;
}) {
  const t = useT();
  const [asking, setAsking] = useState(false);
  const part = project.match?.flatMap((point) =>
    point.ask === 'area' && point.fit?.kind === 'part' ? [point.fit] : [],
  )[0];
  return (
    <article className="grid items-center gap-lg lg:grid-cols-12 lg:gap-12">
      <div className={cn(styles.spread, 'lg:col-span-8', flip && 'lg:order-2')}>
        <ProjectImage
          media={project.heroImage}
          alt={`${project.name}, ${project.block.name}`}
          ratio="3 / 2"
          sizes="(min-width: 1024px) 820px, 100vw"
          showImpressionLabel
          className={cn(
            'rounded-md',
            !project.heroImage && 'bg-indigo [&>span]:text-on-indigo-variant',
          )}
        />
      </div>
      <div className="min-w-0 lg:col-span-4">
        <h3 className="text-[32px] leading-[1.1] font-light tracking-[-0.02em] text-balance text-on-surface lg:text-[44px]">
          {project.name}
        </h3>
        <div className="mt-md flex flex-col gap-xs text-body-md text-on-surface-variant">
          <p>
            <PlaceText project={project} mode="commercial" />
          </p>
          <p className="empty:hidden">
            <DistanceText project={project} />
          </p>
          <p>
            <WhenText project={project} />
          </p>
        </div>
        <dl className="mt-xl flex flex-col gap-lg border-t border-outline-variant pt-xl">
          {project.areaMinSqft != null ? (
            <div>
              <dt className={TERM}>
                <TypesText project={project} />
              </dt>
              <dd className={FIGURE}>
                <AreaRange min={project.areaMinSqft} max={project.areaMaxSqft} />
                {project.areaIsCarpet ? ` ${t('carpet')}` : ''}
              </dd>
            </div>
          ) : project.unitTypes.length ? (
            <div>
              <dt className={TERM}>{t('Space type')}</dt>
              <dd className={FIGURE}>
                <TypesText project={project} />
              </dd>
            </div>
          ) : null}
          <div>
            <dt className={TERM}>{t('Price')}</dt>
            <dd>
              {/* The same size as the space above, whether a figure or "on request". */}
              <ProjectPrice
                project={project}
                mode="commercial"
                offer={offer}
                className="[&>p:first-child]:mt-xs [&>p:first-child]:text-[24px] [&>p:first-child]:leading-8 [&>p:first-child]:font-light"
              />
            </dd>
          </div>
        </dl>
        {commuteNote ? <p className="mt-lg text-body-md">{commuteNote}</p> : null}
        {project.match ? <Answers points={project.match} /> : null}
        <div className="mt-xl flex flex-wrap items-center gap-sm">
          {part ? (
            // On its own line: three controls do not fit side by side in this column.
            <Button size="lg" fullWidth onClick={() => setAsking(true)}>
              <MessageSquare className="size-4" aria-hidden="true" />
              {t('Ask for this space')}
            </Button>
          ) : null}
          <ProjectLink
            slug={project.slug}
            mode="commercial"
            // One lead button: asking about the floor, where that is the way in.
            className={buttonVariants({ variant: part ? 'secondary' : 'primary', size: 'lg' })}
          >
            <ArrowUpRight className="size-4" aria-hidden="true" />
            {t('View building')}
          </ProjectLink>
          <SaveButton projectId={project.id} projectName={project.name} tone="plain" />
        </div>
        {part && asking ? (
          <RequestSheet
            kind="quotation"
            project={{ id: project.id, slug: project.slug, name: project.name }}
            units={[]}
            space={{ part, offer: offer ?? 'lease' }}
            onClose={() => setAsking(false)}
          />
        ) : null}
      </div>
    </article>
  );
}
