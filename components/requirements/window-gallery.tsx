'use client';

/**
 * A tall window onto the buildings that answer so far, one at a time. It moves on by itself until
 * the visitor takes over or pauses it, and never for someone who asked for less motion.
 */
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import { PlaceText } from '@/components/ui/project-facts';
import { ProjectImage } from '@/components/ui/project-image';
import { ProjectLink } from '@/components/ui/project-link';
import { useT } from '@/i18n/t';
import type { ProjectSummary } from '@/data/types';
import { cn } from '@/lib/utils';
import styles from './requirements.module.css';

const STAY_MS = 5000;
const ROUND =
  'inline-flex size-[44px] shrink-0 items-center justify-center rounded-full hover:bg-white/15';

export function WindowGallery({ projects: all }: { projects: ProjectSummary[] }) {
  const t = useT();
  // The window is for pictures: a building without one waits for its spread below. With none at
  // all, they still show, as a dark pane that says so.
  const pictured = all.filter((p) => p.heroImage);
  const projects = pictured.length ? pictured : all;
  const list = projects.map((p) => p.id).join();
  // A new answer brings a new set of buildings: start from its first.
  const [turn, setTurn] = useState({ list, at: 0 });
  if (turn.list !== list) setTurn({ list, at: 0 });
  const [playing, setPlaying] = useState(true);
  const count = projects.length;
  const active = turn.list === list ? Math.min(turn.at, count - 1) : 0;
  const current = projects[active];

  useEffect(() => {
    if (!playing || count < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(
      () => setTurn((v) => ({ ...v, at: (v.at + 1) % count })),
      STAY_MS,
    );
    return () => window.clearInterval(timer);
  }, [playing, count]);

  const go = (step: number) => {
    setPlaying(false);
    setTurn((v) => ({ ...v, at: (active + step + count) % count }));
  };

  if (!current) return <div className={styles.window} />;

  return (
    <div
      role="group"
      aria-label={t('Buildings that fit')}
      className="relative flex h-full flex-col"
    >
      <div className={styles.window}>
        {projects.map((project, i) => {
          // Only the one shown and its neighbours are loaded.
          const near = Math.min(Math.abs(i - active), count - Math.abs(i - active)) <= 1;
          if (!near) return null;
          return (
            <div
              key={project.id}
              aria-hidden={i !== active}
              className={cn(styles.picture, i === active && styles.shown)}
            >
              <ProjectImage
                media={project.heroImage}
                alt={`${project.name}, ${project.block.name}`}
                fill
                sizes="(min-width: 1024px) 720px, 100vw"
                priority={i === active}
                showImpressionLabel
                // The building's name is at the foot, so the tag goes to the head.
                className="bg-transparent [&>span]:text-on-indigo-variant [&>span.rounded-sm]:top-sm [&>span.rounded-sm]:bottom-auto [&>span.rounded-sm]:text-white"
              />
            </div>
          );
        })}
        <ProjectLink slug={current.slug} mode="commercial" className="absolute inset-0 z-10">
          <span className="sr-only">{current.name}</span>
        </ProjectLink>
      </div>

      {/* Written on the foot of the window, so the window can run to the edge. */}
      <div className={styles.caption}>
        <div className="min-w-0 flex-1">
          <p className="truncate text-title-lg">{current.name}</p>
          <p className="truncate text-body-sm text-on-indigo-variant">
            <PlaceText project={current} mode="commercial" />
          </p>
        </div>
        {/* One building has nothing to turn to. */}
        {count > 1 ? (
          <>
            <button
              type="button"
              aria-label={t('Previous building')}
              onClick={() => go(-1)}
              className={ROUND}
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={t('Next building')}
              onClick={() => go(1)}
              className={ROUND}
            >
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={t(playing ? 'Pause the pictures' : 'Play the pictures')}
              onClick={() => setPlaying((v) => !v)}
              className={cn(ROUND, 'motion-reduce:hidden')}
            >
              {playing ? (
                <Pause className="size-4" aria-hidden="true" />
              ) : (
                <Play className="size-4" aria-hidden="true" />
              )}
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
