'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { SectionNav } from '@/components/project/section-nav';
import { ProjectSection } from '@/components/project/project-section';
import { ProjectImage } from '@/components/ui/project-image';
import { galleryCaption, type GalleryGroup } from '@/lib/gallery';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/t';

const PhotoViewer = dynamic(() => import('@/components/ui/photo-viewer'), { ssr: false });

/**
 * Pictures by group. Tapping one opens the viewer, which steps through the photos only,
 * or through the plans only.
 */
export function GalleryView({ groups }: { groups: GalleryGroup[] }) {
  const t = useT();
  const [open, setOpen] = useState<{ plans: boolean; at: number } | null>(null);
  const inViewer = (plans: boolean) =>
    groups.filter((g) => g.isPlan === plans).flatMap((g) => g.items);

  return (
    <div className="flex flex-col lg:gap-lg">
      {groups.length > 1 ? (
        <SectionNav
          label={t('Gallery sections')}
          sections={groups.map(({ id, label }) => ({ id, label }))}
        />
      ) : null}

      {groups.map((group, g) => (
        <ProjectSection
          key={group.id}
          id={group.id}
          title={t(group.label)}
          aside={group.items.length}
          // The five-item bar stays on one row from lg up, unlike the project page's.
          className="px-5 lg:scroll-mt-[82px] lg:px-0"
        >
          <ul className="grid grid-cols-2 gap-sm lg:grid-cols-3 lg:gap-md">
            {group.items.map((item, i) => (
              <li
                key={item.id}
                // No lone half-width picture on phones.
                className={cn(
                  i === 0 && group.items.length % 2 === 1 && 'col-span-2 lg:col-span-1',
                )}
              >
                <button
                  type="button"
                  onClick={() =>
                    setOpen({
                      plans: group.isPlan,
                      at: inViewer(group.isPlan).findIndex((m) => m.id === item.id),
                    })
                  }
                  className="block w-full cursor-zoom-in overflow-hidden rounded-lg text-left hover:opacity-90"
                >
                  <ProjectImage
                    media={item}
                    alt={item.title}
                    ratio="3 / 2"
                    sizes="(min-width: 1280px) 400px, (min-width: 1024px) 33vw, 100vw"
                    priority={g === 0 && i < 2}
                    showImpressionLabel={!group.isPlan}
                    className={group.isPlan ? 'bg-surface-container-lowest' : undefined}
                    imageClassName={group.isPlan ? 'object-contain' : undefined}
                  />
                  <span className="sr-only">{t('View full screen')}</span>
                </button>
                {group.isPlan ? (
                  <p className="pt-xs text-label-md text-on-surface">{item.title}</p>
                ) : null}
              </li>
            ))}
          </ul>
        </ProjectSection>
      ))}

      {open ? (
        <PhotoViewer
          images={inViewer(open.plans).map((m) => ({
            src: m.url!,
            alt: m.altText,
            caption: galleryCaption(m, t),
          }))}
          startAt={open.at}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </div>
  );
}
