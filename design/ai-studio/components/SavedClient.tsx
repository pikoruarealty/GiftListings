'use client';

import React from 'react';
import Link from 'next/link';
import { Heart, MessageCircle, Trash2, ChevronRight } from 'lucide-react';
import { PROJECTS, formatAreaRange } from '@/lib/data';
import { useApp } from '@/components/AppProvider';
import { AppShell } from '@/components/AppShell';
import { DesktopHeader } from '@/components/DesktopHeader';
import { BottomTabBar } from '@/components/BottomTabBar';
import { SmartImage } from '@/components/SmartImage';

export function SavedClient() {
  const { savedIds, toggleSaved, areaUnit, openLeadSheet, showToast } = useApp();

  const savedProjects = savedIds
    .map((slug) => PROJECTS.find((p) => p.slug === slug))
    .filter((p): p is (typeof PROJECTS)[number] => Boolean(p));

  const handleShareShortlist = async () => {
    const lines = [
      'My GIFT Listings shortlist:',
      ...savedProjects.map(
        (p) => `- ${p.name} (${p.block}, ${p.zoneLabel}) · ${p.priceOnRequest ? 'Price on request' : p.priceDisplay}`
      ),
    ];
    const text = lines.join('\n');
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        showToast('Shortlist copied for WhatsApp');
      } else {
        showToast('Shortlist ready to share');
      }
    } catch {
      showToast('Shortlist copied for WhatsApp');
    }
  };

  return (
    <AppShell className="flex flex-col pb-24 lg:pb-12">
      <DesktopHeader />

      <header className="sticky top-0 lg:top-[68px] z-30 bg-surface-container-lowest border-b border-outline-variant">
        <div className="lg:max-w-[1120px] lg:mx-auto px-lg lg:px-8 h-14 flex items-center justify-between">
          <h1 className="text-headline-md text-on-surface">Saved</h1>
          <span className="text-label-md text-on-surface-variant tabular-nums">
            {savedProjects.length} {savedProjects.length === 1 ? 'project' : 'projects'}
          </span>
        </div>
      </header>

      {savedProjects.length === 0 ? (
        <div className="flex-1 px-lg py-2xl flex flex-col items-center justify-center text-center gap-md">
          <span className="w-16 h-16 rounded-full bg-surface-container-low border border-outline-variant inline-flex items-center justify-center text-on-surface-variant">
            <Heart className="w-7 h-7" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-xs max-w-[260px]">
            <h2 className="text-headline-md text-on-surface">No saved projects yet</h2>
            <p className="text-body-sm text-on-surface-variant">
              Tap the heart icon on any residence or office tower to keep it handy here.
            </p>
          </div>
          <Link
            href="/listings"
            className="min-h-[44px] px-xl rounded-lg bg-primary text-on-primary text-label-lg inline-flex items-center justify-center"
          >
            Browse projects
          </Link>
        </div>
      ) : (
        <div className="lg:max-w-[1120px] lg:mx-auto lg:w-full px-lg lg:px-8 py-lg flex flex-col gap-md">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-md">
            <p className="text-body-sm text-on-surface-variant">
              Stored on this device. Compare or share your shortlisted GIFT City projects.
            </p>

            <button
              type="button"
              onClick={handleShareShortlist}
              className="min-h-[44px] lg:px-6 rounded-lg border border-success bg-surface-container-lowest text-success text-label-lg inline-flex items-center justify-center gap-xs whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>Share on WhatsApp</span>
            </button>
          </div>

          <div className="flex flex-col lg:grid lg:grid-cols-2 gap-md lg:gap-6">
            {savedProjects.map((project) => (
              <article
                key={project.slug}
                className="rounded-lg border border-outline-variant bg-surface-container-lowest overflow-hidden"
              >
                <div className="flex gap-md p-md">
                  <Link
                    href={`/projects/${project.slug}`}
                    className="w-24 h-24 rounded-md overflow-hidden shrink-0 bg-surface-container-low"
                  >
                    <SmartImage
                      src={project.heroImage}
                      alt={project.name}
                      className="w-full h-full object-cover"
                      fallbackLabel={project.monogram}
                    />
                  </Link>
                  <div className="min-w-0 flex-1 flex flex-col justify-between gap-xs">
                    <div>
                      <div className="flex items-start justify-between gap-xs">
                        <Link
                          href={`/projects/${project.slug}`}
                          className="text-title-lg text-on-surface truncate hover:text-primary"
                        >
                          {project.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleSaved(project.slug, project.name)}
                          aria-label={`Remove ${project.name} from saved`}
                          className="w-8 h-8 -mt-1 -mr-1 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:text-error shrink-0"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                      <p className="text-body-sm text-on-surface-variant truncate">
                        {project.block}, {project.zoneLabel}
                        {project.zoneType ? ` · ${project.zoneType}` : ''}
                      </p>
                      <p className="text-label-sm text-on-surface-variant tabular-nums">
                        {project.configSummary} ·{' '}
                        {formatAreaRange(project.sqftMin, project.sqftMax, areaUnit)}
                      </p>
                    </div>
                    <p className="text-title-sm font-bold text-on-surface tabular-nums">
                      {project.priceOnRequest ? 'Price on request' : project.priceDisplay}
                    </p>
                  </div>
                </div>
                <div className="px-md pb-md grid grid-cols-2 gap-sm">
                  <Link
                    href={`/projects/${project.slug}`}
                    className="min-h-[40px] rounded-lg border border-outline-variant text-on-surface text-label-md inline-flex items-center justify-center gap-0.5"
                  >
                    <span>View details</span>
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => openLeadSheet(project.slug)}
                    className="min-h-[40px] rounded-lg bg-primary text-on-primary text-label-md"
                  >
                    Contact
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      <BottomTabBar />
    </AppShell>
  );
}
