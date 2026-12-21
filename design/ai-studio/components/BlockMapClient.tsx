'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import React, { useMemo, useState } from 'react';
import { User } from 'lucide-react';
import {
  COMMERCIAL_BLOCKS,
  PROJECTS,
  RESIDENTIAL_BLOCKS,
  formatRate,
  type BlockInfo,
  type PropertyCategory,
} from '@/lib/data';
import { useApp } from '@/components/AppProvider';
import { AppShell } from '@/components/AppShell';
import { DesktopHeader } from '@/components/DesktopHeader';
import { BottomTabBar } from '@/components/BottomTabBar';
import { SmartImage } from '@/components/SmartImage';

export function BlockMapClient() {
  const searchParams = useSearchParams();
  const { areaUnit } = useApp();

  const initialMode: PropertyCategory =
    searchParams.get('mode') === 'commercial' ? 'commercial' : 'residential';
  const paramBlock = searchParams.get('block');

  const [mode, setMode] = useState<PropertyCategory>(initialMode);
  const [selectedResName, setSelectedResName] = useState<string>(
    initialMode === 'residential' && paramBlock ? paramBlock : 'Block 41'
  );
  const [selectedComName, setSelectedComName] = useState<string>(
    initialMode === 'commercial' && paramBlock ? paramBlock : 'Block 14'
  );

  const blocks = mode === 'residential' ? RESIDENTIAL_BLOCKS : COMMERCIAL_BLOCKS;
  const activeBlockName = mode === 'residential' ? selectedResName : selectedComName;

  const activeBlock: BlockInfo = useMemo(() => {
    return (
      blocks.find((b) => b.name === activeBlockName && !b.disabled) ??
      blocks.find((b) => !b.disabled) ??
      blocks[0]
    );
  }, [blocks, activeBlockName]);

  const matchingProjects = useMemo(() => {
    const exact = PROJECTS.filter(
      (p) => p.category === mode && p.block === activeBlock.name
    );
    if (exact.length > 0) return exact;
    return PROJECTS.filter((p) => p.category === mode).slice(0, 2);
  }, [mode, activeBlock.name]);

  return (
    <AppShell className="pb-24 lg:pb-12">
      <DesktopHeader />

      <header className="sticky top-0 lg:top-[68px] z-30 bg-surface-container-lowest border-b border-outline-variant">
        <div className="lg:max-w-[1280px] lg:mx-auto px-lg lg:px-8 py-sm flex items-center justify-between">
          <h1 className="text-headline-md text-on-surface">Block map</h1>
          <Link
            href="/my-space"
            aria-label="My space"
            className="w-10 h-10 rounded-full bg-surface-container-low text-on-surface inline-flex items-center justify-center shrink-0"
          >
            <User className="w-5 h-5" aria-hidden="true" />
          </Link>
        </div>
        <div
          className="lg:max-w-[1280px] lg:mx-auto grid grid-cols-2 lg:flex lg:gap-8 lg:px-8 border-t border-outline-variant"
          role="tablist"
          aria-label="Block map category"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'residential'}
            onClick={() => setMode('residential')}
            className={`min-h-[44px] border-b-2 text-label-lg ${
              mode === 'residential'
                ? 'border-primary text-primary'
                : 'border-transparent text-on-surface-variant'
            }`}
          >
            Residential
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'commercial'}
            onClick={() => setMode('commercial')}
            className={`min-h-[44px] border-b-2 text-label-lg ${
              mode === 'commercial'
                ? 'border-primary text-primary'
                : 'border-transparent text-on-surface-variant'
            }`}
          >
            Commercial
          </button>
        </div>
      </header>

      <main className="lg:max-w-[1280px] lg:mx-auto lg:px-8 lg:py-8">
        {/* Schematic Map */}
        <section aria-label="GIFT City schematic block map" className="bg-primary-tint lg:rounded-xl lg:border lg:border-outline-variant px-lg py-md lg:p-6">
          {mode === 'commercial' ? (
            <div className="mb-sm flex items-center gap-md">
              <div className="flex items-center gap-xs">
                <span className="w-3 h-3 rounded-sm bg-primary-container border border-primary inline-block" />
                <span className="text-label-sm text-on-surface">SEZ</span>
              </div>
              <div className="flex items-center gap-xs">
                <span className="w-3 h-3 rounded-sm bg-warm-band border border-outline inline-block" />
                <span className="text-label-sm text-on-surface">DTA</span>
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-3 gap-sm rounded-md bg-surface-container-lowest border border-outline-variant p-md">
            {blocks.map((block) => {
              if (block.disabled) {
                return (
                  <div
                    key={block.id}
                    className="min-h-[68px] rounded-lg border border-outline-variant bg-surface-container p-sm flex flex-col justify-between"
                  >
                    <span className="text-title-sm text-on-surface-variant">{block.name}</span>
                    <span className="text-body-sm text-on-surface-variant tabular-nums">
                      {block.disabledLabel}
                    </span>
                  </div>
                );
              }

              const selected = block.name === activeBlock.name;
              const isSez = mode === 'commercial' && block.zoneType === 'SEZ';
              const isDta = mode === 'commercial' && block.zoneType === 'DTA';

              let cardClasses =
                'min-h-[68px] rounded-lg p-sm text-left flex flex-col justify-between ';
              if (mode === 'residential') {
                cardClasses += selected
                  ? 'border-2 border-primary bg-primary-tint text-primary'
                  : 'border border-outline-variant bg-surface-container-low text-on-surface';
              } else if (isSez) {
                cardClasses += selected
                  ? 'border-2 border-primary bg-primary-container text-on-primary-container'
                  : 'border border-primary/40 bg-primary-container/60 text-on-primary-container';
              } else if (isDta) {
                cardClasses += selected
                  ? 'border-2 border-primary bg-warm-band text-on-surface'
                  : 'border border-outline bg-warm-band text-on-surface';
              }

              return (
                <button
                  key={block.id}
                  type="button"
                  onClick={() =>
                    mode === 'residential'
                      ? setSelectedResName(block.name)
                      : setSelectedComName(block.name)
                  }
                  className={cardClasses}
                >
                  <div className="flex items-center justify-between gap-xs">
                    <span className="text-title-sm font-bold">{block.name}</span>
                    {mode === 'commercial' && block.zoneType ? (
                      <span className="text-label-sm opacity-90">{block.zoneType}</span>
                    ) : null}
                  </div>
                  <span
                    className={`text-body-sm tabular-nums ${
                      selected && mode === 'residential'
                        ? 'text-primary'
                        : isSez
                        ? 'text-on-primary-container'
                        : 'text-on-surface-variant'
                    }`}
                  >
                    {block.projectCount} projects
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Selected Block Sheet Panel */}
        <section
          aria-label="Selected block projects"
          className="rounded-t-2xl lg:rounded-xl -mt-2 lg:mt-6 bg-surface-container-lowest border-t lg:border border-outline-variant px-lg lg:px-6 py-lg flex flex-col gap-md"
        >
          <div className="lg:hidden w-10 h-1 rounded-full bg-outline-variant mx-auto" />
          <div className="flex items-baseline justify-between gap-sm">
            <div>
              <div className="flex items-center gap-sm">
                <h2 className="text-headline-md text-on-surface">{activeBlock.name}</h2>
                {mode === 'commercial' && activeBlock.zoneType ? (
                  <span className="px-sm py-0.5 rounded-sm bg-primary-tint text-primary text-label-sm">
                    {activeBlock.zoneType}
                  </span>
                ) : null}
              </div>
              <p className="text-body-sm text-on-surface-variant tabular-nums">
                {activeBlock.projectCount} projects
              </p>
            </div>
            <div className="text-right">
              <p className="text-title-md text-on-surface tabular-nums">
                {formatRate(activeBlock.avgRateSqft, areaUnit)}
              </p>
              <p className="text-body-sm text-on-surface-variant">Avg. rate</p>
            </div>
          </div>

          <div className="flex flex-col lg:grid lg:grid-cols-2 gap-sm lg:gap-4">
            {matchingProjects.map((project) => (
              <Link
                key={project.slug}
                href={`/projects/${project.slug}`}
                className="rounded-md bg-surface-container-lowest border border-outline-variant p-md flex items-center gap-md hover:border-primary"
              >
                <SmartImage
                  src={project.heroImage}
                  alt={project.name}
                  fallbackLabel={project.monogram}
                  className="w-20 h-20 rounded-lg object-cover shrink-0"
                />
                <div className="min-w-0 flex-1 flex flex-col gap-xs">
                  <div className="flex items-center justify-between gap-sm">
                    <h3 className="text-title-lg text-on-surface truncate">{project.name}</h3>
                    {mode === 'commercial' && project.zoneType ? (
                      <span className="px-sm py-0.5 rounded-sm bg-primary-tint text-primary text-label-sm shrink-0">
                        {project.zoneType}
                      </span>
                    ) : (
                      <span className="px-sm py-0.5 rounded-sm bg-success-container text-on-success-container text-label-sm shrink-0">
                        RERA
                      </span>
                    )}
                  </div>
                  <p className="text-body-sm text-on-surface-variant truncate">
                    by {project.developerName} · {project.configSummary}
                  </p>
                  <p className="text-title-md text-on-surface tabular-nums">
                    {project.priceDisplay}
                  </p>
                </div>
              </Link>
            ))}
          </div>

          <Link
            href={`/listings?category=${mode}&block=${encodeURIComponent(activeBlock.name)}`}
            className="w-full lg:w-auto lg:self-start lg:px-8 min-h-[44px] rounded-lg bg-primary text-on-primary text-label-lg inline-flex items-center justify-center tabular-nums"
          >
            View all {activeBlock.projectCount} projects
          </Link>
        </section>
      </main>

      <BottomTabBar />
    </AppShell>
  );
}
