'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Heart, Clock, CheckCircle2, ChevronRight } from 'lucide-react';
import { PROJECTS, formatAreaRange } from '@/lib/data';
import { useApp } from '@/components/AppProvider';
import { AppShell } from '@/components/AppShell';
import { DesktopHeader } from '@/components/DesktopHeader';
import { MobileFooter } from '@/components/MobileFooter';
import { SmartImage } from '@/components/SmartImage';

export function MySpaceClient() {
  const { recentIds, enquiries, isSaved, toggleSaved, areaUnit, setAreaUnit } = useApp();
  const [tab, setTab] = useState<'recent' | 'enquiries'>('recent');

  const recentProjects = recentIds
    .map((slug) => PROJECTS.find((p) => p.slug === slug))
    .filter((p): p is (typeof PROJECTS)[number] => Boolean(p));

  return (
    <AppShell className="flex flex-col pb-12 lg:pb-0">
      <DesktopHeader />
      <header className="lg:hidden sticky top-0 z-30 bg-surface-container-lowest border-b border-outline-variant px-md h-14 flex items-center gap-xs">
        <Link
          href="/menu"
          aria-label="Back to menu"
          className="w-10 h-10 rounded-full inline-flex items-center justify-center text-on-surface hover:bg-surface-container-low shrink-0"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </Link>
        <div className="min-w-0">
          <h1 className="text-title-lg text-on-surface">My space</h1>
          <p className="text-label-sm text-on-surface-variant">Stored on this device</p>
        </div>
      </header>

      <div className="lg:max-w-[880px] lg:mx-auto lg:w-full lg:px-8 lg:py-8 flex flex-col">
        <div className="hidden lg:flex items-baseline justify-between border-b border-outline-variant pb-4 mb-6">
          <div>
            <h1 className="text-[28px] font-bold text-on-surface">My space</h1>
            <p className="text-body-sm text-on-surface-variant mt-1">
              Recently viewed projects, enquiries &amp; display preferences stored on this device
            </p>
          </div>
          <Link href="/menu" className="text-label-md text-primary hover:underline">
            Back to menu
          </Link>
        </div>

        {/* Segment Tabs */}
        <div className="px-lg lg:px-0 pt-md lg:pt-0 pb-sm bg-surface lg:bg-transparent">
          <div className="grid grid-cols-2 lg:max-w-[420px] rounded-lg border border-outline-variant bg-surface-container-low p-1">
            <button
              type="button"
              onClick={() => setTab('recent')}
              className={`h-9 rounded-md text-label-md ${
                tab === 'recent'
                  ? 'bg-surface-container-lowest text-primary font-bold shadow-sm'
                  : 'text-on-surface-variant'
              }`}
            >
              Recently viewed ({recentProjects.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('enquiries')}
              className={`h-9 rounded-md text-label-md ${
                tab === 'enquiries'
                  ? 'bg-surface-container-lowest text-primary font-bold shadow-sm'
                  : 'text-on-surface-variant'
              }`}
            >
              My enquiries ({enquiries.length})
            </button>
          </div>
        </div>

        <div className="px-lg lg:px-0 py-md flex flex-col gap-md">
        {tab === 'recent' ? (
          recentProjects.length === 0 ? (
            <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-lg text-center flex flex-col gap-sm">
              <Clock className="w-6 h-6 text-on-surface-variant mx-auto" aria-hidden="true" />
              <p className="text-body-sm text-on-surface-variant">
                Projects you inspect will appear here automatically.
              </p>
              <Link href="/listings" className="text-label-md text-primary underline">
                Browse listings
              </Link>
            </div>
          ) : (
            <div className="flex flex-col lg:grid lg:grid-cols-2 gap-sm lg:gap-4">
              {recentProjects.map((project) => {
                const saved = isSaved(project.slug);
                return (
                  <div
                    key={project.slug}
                    className="rounded-lg border border-outline-variant bg-surface-container-lowest p-sm flex items-center gap-sm"
                  >
                    <Link
                      href={`/projects/${project.slug}`}
                      className="w-20 h-20 rounded-md overflow-hidden shrink-0 bg-surface-container-low"
                    >
                      <SmartImage
                        src={project.heroImage}
                        alt={project.name}
                        className="w-full h-full object-cover"
                        fallbackLabel={project.monogram}
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/projects/${project.slug}`}
                        className="text-title-sm font-bold text-on-surface truncate block hover:text-primary"
                      >
                        {project.name}
                      </Link>
                      <p className="text-label-sm text-on-surface-variant truncate">
                        {project.block}, {project.zoneLabel}
                      </p>
                      <p className="text-label-sm text-on-surface-variant tabular-nums">
                        {formatAreaRange(project.sqftMin, project.sqftMax, areaUnit)}
                      </p>
                      <p className="text-label-md text-primary tabular-nums">
                        {project.priceOnRequest ? 'Price on request' : project.priceDisplay}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleSaved(project.slug, project.name)}
                      aria-label={saved ? 'Remove from saved' : 'Save project'}
                      className="w-9 h-9 rounded-full inline-flex items-center justify-center text-on-surface-variant shrink-0"
                    >
                      <Heart
                        className="w-5 h-5"
                        fill={saved ? '#0E5E6F' : 'none'}
                        stroke={saved ? '#0E5E6F' : 'currentColor'}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          )
        ) : enquiries.length === 0 ? (
          <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-lg text-center">
            <p className="text-body-sm text-on-surface-variant">
              No enquiries or site visits booked on this device yet.
            </p>
          </div>
        ) : (
          <div className="flex flex-col lg:grid lg:grid-cols-2 gap-sm lg:gap-4">
            {enquiries.map((enq) => (
              <Link
                key={enq.id}
                href={`/projects/${enq.projectSlug}`}
                className="rounded-lg border border-outline-variant bg-surface-container-lowest p-md flex flex-col gap-xs hover:border-primary"
              >
                <div className="flex items-start justify-between gap-sm">
                  <div className="min-w-0">
                    <p className="text-title-sm font-bold text-on-surface truncate">
                      {enq.projectName}
                    </p>
                    <p className="text-label-sm text-on-surface-variant tabular-nums">
                      {enq.id} · {enq.dateLabel}
                    </p>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" aria-hidden="true" />
                </div>
                {enq.detail ? (
                  <p className="text-body-sm text-on-surface-variant">{enq.detail}</p>
                ) : null}
                <div className="flex flex-wrap items-center gap-xs pt-xs">
                  {enq.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-sm py-0.5 rounded-sm bg-primary-tint text-primary text-label-sm"
                    >
                      {tag}
                    </span>
                  ))}
                  <span className="ml-auto text-label-sm text-primary inline-flex items-center">
                    <span>Open</span>
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Preferences */}
        <section className="pt-md border-t border-outline-variant flex flex-col gap-sm">
          <h2 className="text-title-lg text-on-surface">Preferences</h2>
          <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-md flex items-center justify-between gap-md">
            <div>
              <p className="text-title-sm font-bold text-on-surface">Area unit</p>
              <p className="text-label-sm text-on-surface-variant">
                Applied across listings &amp; floor plans
              </p>
            </div>
            <div className="inline-flex rounded-full border border-outline-variant bg-surface-container-low p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setAreaUnit('sqft')}
                className={`h-8 px-md rounded-full text-label-sm ${
                  areaUnit === 'sqft'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant'
                }`}
              >
                sq ft
              </button>
              <button
                type="button"
                onClick={() => setAreaUnit('sqm')}
                className={`h-8 px-md rounded-full text-label-sm ${
                  areaUnit === 'sqm'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant'
                }`}
              >
                sq m
              </button>
            </div>
          </div>
        </section>
        </div>
      </div>

      <div className="hidden lg:block mt-auto">
        <MobileFooter />
      </div>
    </AppShell>
  );
}
