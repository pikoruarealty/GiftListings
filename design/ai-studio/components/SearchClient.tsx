'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useMemo, useState } from 'react';
import {
  User,
  Search,
  Mic,
  History,
  ArrowUpLeft,
  Building2,
  MapPin,
  X,
} from 'lucide-react';
import { COMMERCIAL_BLOCKS, DEVELOPERS, PROJECTS, RESIDENTIAL_BLOCKS } from '@/lib/data';
import { useApp } from '@/components/AppProvider';
import { AppShell } from '@/components/AppShell';
import { DesktopHeader } from '@/components/DesktopHeader';
import { BottomTabBar } from '@/components/BottomTabBar';

const POPULAR_SEARCHES = [
  { label: '2 BHK Block 41', href: '/listings?category=residential&bhk=2%20BHK&block=Block%2041' },
  { label: 'SEZ offices', href: '/listings?category=commercial&zone=SEZ' },
  { label: 'Ready to move', href: '/listings?status=Ready%20to%20move' },
  { label: 'Under ₹1 Cr', href: '/listings?maxPrice=100' },
];

export function SearchClient() {
  const router = useRouter();
  const { recentSearches, addRecentSearch, clearRecentSearches, showToast } = useApp();
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();

  const matchedProjects = useMemo(() => {
    if (!q) return PROJECTS.slice(0, 3);
    return PROJECTS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.block.toLowerCase().includes(q) ||
        p.developerName.toLowerCase().includes(q) ||
        p.configSummary.toLowerCase().includes(q) ||
        (p.zoneType?.toLowerCase().includes(q) ?? false)
    );
  }, [q]);

  const matchedDevelopers = useMemo(() => {
    if (!q) return DEVELOPERS.slice(0, 2);
    return DEVELOPERS.filter((d) => d.name.toLowerCase().includes(q));
  }, [q]);

  const matchedBlocks = useMemo(() => {
    const all = [
      ...RESIDENTIAL_BLOCKS.filter((b) => !b.disabled),
      ...COMMERCIAL_BLOCKS,
    ];
    if (!q) {
      return [
        RESIDENTIAL_BLOCKS.find((b) => b.name === 'Block 41')!,
        COMMERCIAL_BLOCKS.find((b) => b.name === 'Block 14')!,
      ];
    }
    return all.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.zoneLabel.toLowerCase().includes(q) ||
        (b.zoneType?.toLowerCase().includes(q) ?? false)
    );
  }, [q]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = query.trim();
    if (!clean) return;
    addRecentSearch(clean);
    router.push(`/listings?q=${encodeURIComponent(clean)}`);
  };

  return (
    <AppShell className="bg-surface-container-lowest pb-24 lg:pb-12 flex flex-col">
      <DesktopHeader />

      <div className="lg:max-w-[780px] lg:mx-auto lg:w-full flex flex-col">
      <header className="sticky top-0 lg:top-[68px] z-30 bg-surface-container-lowest border-b border-outline-variant px-lg py-sm flex items-center justify-between gap-sm">
        <h1 className="text-headline-md text-on-surface">Search</h1>
        <Link
          href="/my-space"
          aria-label="My space"
          className="w-10 h-10 rounded-full bg-surface-container-low text-on-surface inline-flex items-center justify-center shrink-0"
        >
          <User className="w-5 h-5" aria-hidden="true" />
        </Link>
      </header>

      <div className="px-lg py-md border-b border-outline-variant bg-surface-container-lowest">
        <form onSubmit={handleSubmit} className="relative flex items-center">
          <Search
            className="w-5 h-5 absolute left-md text-on-surface-variant pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Search "2 BHK in Block 41"'
            className="w-full min-h-[44px] pl-10 pr-20 py-sm rounded-lg border border-primary bg-surface-container-lowest text-on-surface text-body-md placeholder:text-outline focus:outline-none focus:ring-1 focus:ring-primary"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-10 w-8 h-8 inline-flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-low"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : null}
          <button
            type="button"
            aria-label="Voice search"
            onClick={() => {
              setQuery('SEZ');
              showToast('Voice input simulated: "SEZ"');
            }}
            className="absolute right-1 w-10 h-10 inline-flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-low"
          >
            <Mic className="w-5 h-5" aria-hidden="true" />
          </button>
        </form>
      </div>

      <main className="flex-1 flex flex-col">
        {!q ? (
          <>
            {/* Popular searches */}
            <section className="px-lg py-md border-b border-outline-variant">
              <h2 className="text-title-sm text-on-surface-variant mb-sm">Popular searches</h2>
              <div className="flex flex-wrap gap-sm">
                {POPULAR_SEARCHES.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => addRecentSearch(item.label)}
                    className="inline-flex items-center min-h-[36px] px-md rounded-full bg-surface-container-lowest text-on-surface border border-outline-variant text-label-md hover:bg-surface-container-low"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </section>

            {/* Recent searches */}
            {recentSearches.length > 0 ? (
              <section className="px-lg py-md">
                <div className="flex items-center justify-between mb-xs">
                  <h2 className="text-title-sm text-on-surface-variant">Recent searches</h2>
                  <button
                    type="button"
                    onClick={clearRecentSearches}
                    className="text-label-md text-primary min-h-[36px] px-xs"
                  >
                    Clear
                  </button>
                </div>
                <div className="divide-y divide-outline-variant">
                  {recentSearches.map((term) => (
                    <Link
                      key={term}
                      href={`/listings?q=${encodeURIComponent(term)}`}
                      className="min-h-[44px] py-sm flex items-center justify-between gap-sm"
                    >
                      <div className="flex items-center gap-md min-w-0">
                        <History
                          className="w-5 h-5 text-on-surface-variant shrink-0"
                          aria-hidden="true"
                        />
                        <span className="text-body-md text-on-surface truncate">{term}</span>
                      </div>
                      <ArrowUpLeft
                        className="w-[18px] h-[18px] text-on-surface-variant shrink-0"
                        aria-hidden="true"
                      />
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}

            <div className="h-2 bg-surface-container" />
          </>
        ) : null}

        {/* Suggestions: Projects */}
        {matchedProjects.length > 0 ? (
          <section className="px-lg py-md">
            <h2 className="text-title-sm text-on-surface-variant mb-xs">Projects</h2>
            <div className="divide-y divide-outline-variant">
              {matchedProjects.map((project) => (
                <Link
                  key={project.slug}
                  href={`/projects/${project.slug}`}
                  onClick={() => addRecentSearch(project.name)}
                  className="min-h-[44px] py-sm flex items-center justify-between gap-sm"
                >
                  <div className="flex items-center gap-md min-w-0">
                    <Building2 className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-title-sm text-on-surface truncate">{project.name}</p>
                      <p className="text-body-sm text-on-surface-variant truncate">
                        {project.block}, {project.zoneLabel} · {project.priceDisplay}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-sm py-0.5 rounded-sm text-label-sm shrink-0 ${
                      project.category === 'commercial' && project.zoneType === 'SEZ'
                        ? 'bg-primary-container text-on-primary-container'
                        : 'bg-success-container text-on-success-container'
                    }`}
                  >
                    {project.category === 'commercial' && project.zoneType === 'SEZ'
                      ? 'SEZ'
                      : 'RERA'}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {matchedProjects.length > 0 && matchedDevelopers.length > 0 ? (
          <div className="h-2 bg-surface-container" />
        ) : null}

        {/* Suggestions: Developers */}
        {matchedDevelopers.length > 0 ? (
          <section className="px-lg py-md">
            <h2 className="text-title-sm text-on-surface-variant mb-xs">Developers</h2>
            <div className="divide-y divide-outline-variant">
              {matchedDevelopers.map((dev) => (
                <Link
                  key={dev.id}
                  href={`/developers/${dev.slug}`}
                  className="min-h-[44px] py-sm flex items-center justify-between gap-sm"
                >
                  <div className="flex items-center gap-md">
                    <span className="w-8 h-8 rounded-lg bg-surface-container-low text-on-surface text-title-sm flex items-center justify-center">
                      {dev.monogram}
                    </span>
                    <span className="text-body-md text-on-surface">{dev.name}</span>
                  </div>
                  <span className="text-label-sm text-on-surface-variant tabular-nums">
                    {dev.projectCount} projects
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {matchedBlocks.length > 0 ? <div className="h-2 bg-surface-container" /> : null}

        {/* Suggestions: Blocks */}
        {matchedBlocks.length > 0 ? (
          <section className="px-lg py-md">
            <h2 className="text-title-sm text-on-surface-variant mb-xs">Blocks</h2>
            <div className="divide-y divide-outline-variant">
              {matchedBlocks.map((block) => (
                <Link
                  key={block.id}
                  href={`/listings?block=${encodeURIComponent(block.name)}&category=${block.category}`}
                  className="min-h-[44px] py-sm flex items-center justify-between gap-sm"
                >
                  <div className="flex items-center gap-md">
                    <MapPin
                      className="w-5 h-5 text-on-surface-variant shrink-0"
                      aria-hidden="true"
                    />
                    <span className="text-body-md text-on-surface">
                      {block.name} · {block.zoneLabel}
                      {block.zoneType ? ` (${block.zoneType})` : ''}
                    </span>
                  </div>
                  <span className="text-label-sm text-on-surface-variant tabular-nums">
                    {block.projectCount} projects
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {q &&
        matchedProjects.length === 0 &&
        matchedDevelopers.length === 0 &&
        matchedBlocks.length === 0 ? (
          <div className="p-xl text-center flex flex-col items-center gap-sm">
            <p className="text-title-lg text-on-surface">No suggestions for &ldquo;{query}&rdquo;</p>
            <Link
              href="/listings"
              className="min-h-[44px] px-lg rounded-lg bg-primary text-on-primary text-label-lg inline-flex items-center"
            >
              Browse all projects
            </Link>
          </div>
        ) : null}
      </main>

      </div>
      <BottomTabBar />
    </AppShell>
  );
}
