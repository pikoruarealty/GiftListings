'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Heart, ShieldCheck, ChevronRight } from 'lucide-react';
import {
  formatAreaRange,
  formatRate,
  type Developer,
  type Project,
} from '@/lib/data';
import { useApp } from '@/components/AppProvider';
import { AppShell } from '@/components/AppShell';
import { DesktopHeader } from '@/components/DesktopHeader';
import { SmartImage } from '@/components/SmartImage';
import { MobileFooter } from '@/components/MobileFooter';
import { BackToTopButton } from '@/components/BackToTopButton';

interface DeveloperClientProps {
  developer: Developer;
  projects: Project[];
}

const FILTERS = ['All', 'Residential', 'Commercial', 'Under construction', 'Ready to move'] as const;

export function DeveloperClient({ developer, projects }: DeveloperClientProps) {
  const { isSaved, toggleSaved, areaUnit, openLeadSheet } = useApp();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      if (filter === 'All') return true;
      if (filter === 'Residential') return p.category === 'residential';
      if (filter === 'Commercial') return p.category === 'commercial';
      if (filter === 'Under construction') return p.status === 'Under construction' || p.status === 'New launch';
      if (filter === 'Ready to move') return p.status === 'Ready to move';
      return true;
    });
  }, [projects, filter]);

  return (
    <AppShell className="flex flex-col">
      <DesktopHeader />

      <header className="lg:hidden sticky top-0 z-30 bg-surface-container-lowest border-b border-outline-variant px-md h-14 flex items-center gap-xs">
        <Link
          href="/developers"
          aria-label="All developers"
          className="w-10 h-10 rounded-full inline-flex items-center justify-center text-on-surface hover:bg-surface-container-low shrink-0"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </Link>
        <h1 className="text-title-lg text-on-surface truncate">{developer.name}</h1>
      </header>

      {/* Developer Summary Card */}
      <section className="bg-primary-tint border-b border-outline-variant">
        <div className="lg:max-w-[1280px] lg:mx-auto px-lg lg:px-8 py-lg flex flex-col gap-md">
        <div className="flex items-start gap-md">
          <div className="w-14 h-14 rounded-xl bg-primary text-on-primary text-headline-md flex items-center justify-center shrink-0">
            {developer.monogram}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-headline-md text-on-surface">{developer.name}</h2>
            <p className="text-body-sm text-on-surface-variant mt-0.5">{developer.tagline}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 lg:max-w-[480px] gap-sm">
          <div className="rounded-lg bg-surface-container-lowest border border-outline-variant p-sm">
            <p className="text-label-sm text-on-surface-variant">Est.</p>
            <p className="text-title-sm font-bold text-on-surface tabular-nums">
              {developer.established}
            </p>
          </div>
          <div className="rounded-lg bg-surface-container-lowest border border-outline-variant p-sm">
            <p className="text-label-sm text-on-surface-variant">GIFT City</p>
            <p className="text-title-sm font-bold text-on-surface tabular-nums">
              {developer.projectCount} projects
            </p>
          </div>
          <div className="rounded-lg bg-surface-container-lowest border border-outline-variant p-sm">
            <p className="text-label-sm text-on-surface-variant">Listed</p>
            <p className="text-title-sm font-bold text-on-surface tabular-nums">
              {projects.length} live
            </p>
          </div>
        </div>
        </div>
      </section>

      {/* Filter Chips */}
      <div className="border-b border-outline-variant bg-surface">
        <div className="lg:max-w-[1280px] lg:mx-auto px-lg lg:px-8 py-md flex items-center gap-xs overflow-x-auto no-scrollbar">
          {FILTERS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`shrink-0 h-9 px-md rounded-full border text-label-md ${
                filter === item
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* Project List */}
      <div className="lg:max-w-[1280px] lg:mx-auto lg:w-full px-lg lg:px-8 py-lg flex flex-col lg:grid lg:grid-cols-2 gap-md lg:gap-6">
        {filtered.length === 0 ? (
          <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-lg text-center flex flex-col gap-sm">
            <p className="text-title-sm font-bold text-on-surface">
              No {filter.toLowerCase()} projects listed
            </p>
            <button
              type="button"
              onClick={() => setFilter('All')}
              className="self-center text-label-md text-primary underline"
            >
              Show all projects by {developer.shortName}
            </button>
          </div>
        ) : (
          filtered.map((project) => {
            const saved = isSaved(project.slug);
            return (
              <article
                key={project.slug}
                className="rounded-lg border border-outline-variant bg-surface-container-lowest overflow-hidden"
              >
                <div className="relative h-[180px] bg-surface-container-low">
                  <Link href={`/projects/${project.slug}`} className="block w-full h-full">
                    <SmartImage
                      src={project.heroImage}
                      alt={project.name}
                      className="w-full h-full object-cover"
                      fallbackLabel={project.name}
                    />
                  </Link>
                  {project.badge ? (
                    <span className="absolute top-3 left-3 px-sm py-0.5 rounded-sm bg-surface-container-lowest text-on-surface text-label-sm font-bold">
                      {project.badge}
                    </span>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => toggleSaved(project.slug, project.name)}
                    aria-label={saved ? 'Remove from saved' : 'Save project'}
                    className="absolute top-3 right-3 w-9 h-9 rounded-full bg-surface-container-lowest/95 inline-flex items-center justify-center"
                  >
                    <Heart
                      className="w-[18px] h-[18px]"
                      fill={saved ? '#0E5E6F' : 'none'}
                      stroke={saved ? '#0E5E6F' : 'currentColor'}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <div className="p-md flex flex-col gap-sm">
                  <div>
                    <div className="flex items-center justify-between gap-xs">
                      <Link
                        href={`/projects/${project.slug}`}
                        className="text-title-lg text-on-surface hover:text-primary truncate"
                      >
                        {project.name}
                      </Link>
                      {project.reraRegistered ? (
                        <span className="px-1.5 py-0.5 rounded-sm bg-success-container text-on-success-container text-label-sm inline-flex items-center gap-0.5 shrink-0">
                          <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                          <span>RERA</span>
                        </span>
                      ) : null}
                    </div>
                    <p className="text-body-sm text-on-surface-variant">
                      {project.block}, {project.zoneLabel} · {project.status}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-sm pt-xs border-t border-outline-variant text-label-sm">
                    <span className="font-bold text-on-surface tabular-nums">
                      {project.priceOnRequest ? 'Price on request' : project.priceDisplay}
                    </span>
                    <span className="text-on-surface-variant tabular-nums">
                      {formatRate(project.rateSqft, areaUnit)}
                    </span>
                  </div>

                  <p className="text-label-sm text-on-surface-variant tabular-nums">
                    {project.configSummary} · {formatAreaRange(project.sqftMin, project.sqftMax, areaUnit)}
                  </p>

                  <div className="grid grid-cols-2 gap-sm pt-xs">
                    <Link
                      href={`/projects/${project.slug}`}
                      className="min-h-[40px] rounded-lg border border-outline-variant text-on-surface text-label-md inline-flex items-center justify-center gap-0.5"
                    >
                      <span>View project</span>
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
                </div>
              </article>
            );
          })
        )}
      </div>

      <MobileFooter />
      <BackToTopButton aboveTabBar={false} />
    </AppShell>
  );
}
