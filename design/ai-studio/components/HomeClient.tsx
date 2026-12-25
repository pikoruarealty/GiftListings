'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  Search,
  Mic,
  Sparkles,
  KeyRound,
  Building2,
  Map,
  Briefcase,
  FileText,
  Heart,
} from 'lucide-react';
import {
  COMMERCIAL_BLOCKS,
  DEVELOPERS,
  PROJECTS,
  RESIDENTIAL_BLOCKS,
  formatRate,
  type PropertyCategory,
} from '@/lib/data';
import { useApp } from '@/components/AppProvider';
import { AppShell } from '@/components/AppShell';
import { DesktopHeader } from '@/components/DesktopHeader';
import { BottomTabBar } from '@/components/BottomTabBar';
import { MobileFooter } from '@/components/MobileFooter';
import { BackToTopButton } from '@/components/BackToTopButton';
import { SmartImage } from '@/components/SmartImage';

const RES_FEATURED_SLUGS = [
  'sobha-dream-heights',
  'the-address',
  'shilp-north-sky',
  'sobha-elysia',
  'nila-vida',
];

const COM_FEATURED_SLUGS = [
  'gift-one-tower',
  'brigade-ifc',
  'pragya-accelerator',
  'shilp-centrica',
  'signature-tower',
];

export function HomeClient() {
  const searchParams = useSearchParams();
  const initialCat: PropertyCategory =
    searchParams.get('category') === 'commercial' ? 'commercial' : 'residential';
  return <HomeClientInner key={initialCat} initialCat={initialCat} />;
}

function HomeClientInner({ initialCat }: { initialCat: PropertyCategory }) {
  const router = useRouter();
  const { isSaved, toggleSaved, openLeadSheet, addRecentSearch, areaUnit, showToast } = useApp();

  const [category, setCategory] = useState<PropertyCategory>(initialCat);
  const [txn, setTxn] = useState<'buy' | 'alt'>('buy');
  const [query, setQuery] = useState('');
  const [slideIndex, setSlideIndex] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeDevId, setActiveDevId] = useState<'sobha' | 'savvy' | 'shilp'>('sobha');

  const trackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const slides = useMemo(() => {
    const slugs = category === 'residential' ? RES_FEATURED_SLUGS : COM_FEATURED_SLUGS;
    return slugs
      .map((s) => PROJECTS.find((p) => p.slug === s))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
  }, [category]);

  useEffect(() => {
    if (trackRef.current) {
      trackRef.current.scrollTo({ left: 0, behavior: 'auto' });
    }
  }, [category]);

  useEffect(() => {
    if (carouselPaused || slides.length === 0) return;
    const id = window.setInterval(() => {
      setSlideIndex((prev) => {
        const next = (prev + 1) % slides.length;
        const track = trackRef.current;
        if (track) {
          track.scrollTo({ left: next * track.clientWidth, behavior: 'smooth' });
        }
        return next;
      });
    }, 5000);
    return () => window.clearInterval(id);
  }, [carouselPaused, slides.length]);

  const handleTrackScroll = () => {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    const idx = Math.round(track.scrollLeft / track.clientWidth);
    if (idx !== slideIndex && idx >= 0 && idx < slides.length) {
      setSlideIndex(idx);
    }
  };

  const handleDotClick = (idx: number) => {
    setSlideIndex(idx);
    const track = trackRef.current;
    if (track) {
      track.scrollTo({ left: idx * track.clientWidth, behavior: 'smooth' });
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const txnParam = txn === 'buy' ? 'buy' : category === 'residential' ? 'rent' : 'lease';
    const trimmed = query.trim();
    if (trimmed) addRecentSearch(trimmed);
    const params = new URLSearchParams({ category, txn: txnParam });
    if (trimmed) params.set('q', trimmed);
    router.push(`/listings?${params.toString()}`);
  };

  const newLaunchCards = useMemo(() => {
    if (category === 'residential') {
      return PROJECTS.filter((p) =>
        ['sobha-dream-heights', 'the-address'].includes(p.slug)
      );
    }
    return PROJECTS.filter((p) => ['shilp-centrica', 'signature-tower'].includes(p.slug));
  }, [category]);

  const blockCards = useMemo(() => {
    if (category === 'residential') {
      return [
        RESIDENTIAL_BLOCKS.find((b) => b.name === 'Block 41')!,
        COMMERCIAL_BLOCKS.find((b) => b.name === 'Block 14')!,
        RESIDENTIAL_BLOCKS.find((b) => b.name === 'Block 53')!,
      ];
    }
    return [
      COMMERCIAL_BLOCKS.find((b) => b.name === 'Block 14')!,
      COMMERCIAL_BLOCKS.find((b) => b.name === 'Block 53')!,
      COMMERCIAL_BLOCKS.find((b) => b.name === 'Block 12')!,
    ];
  }, [category]);

  const commercialTowers = useMemo(
    () => PROJECTS.filter((p) => ['gift-one-tower', 'brigade-ifc'].includes(p.slug)),
    []
  );

  const readyToMoveList = useMemo(() => {
    if (category === 'commercial') {
      return PROJECTS.filter((p) => ['pragya-accelerator', 'gift-one-tower'].includes(p.slug));
    }
    return PROJECTS.filter((p) => ['shilp-north-sky', 'pragya-accelerator'].includes(p.slug));
  }, [category]);

  const homeDevs = useMemo(
    () => DEVELOPERS.filter((d) => ['sobha', 'savvy', 'shilp'].includes(d.id)),
    []
  );

  const activeDevProjects = useMemo(
    () => PROJECTS.filter((p) => p.developerId === activeDevId).slice(0, 2),
    [activeDevId]
  );

  return (
    <AppShell className="pb-16 lg:pb-0">
      <DesktopHeader />

      {/* Mobile Top Header (transparent over banner, solid on scroll) */}
      <header
        className={`lg:hidden fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] z-30 px-lg py-md flex items-center justify-between transition-colors ${
          scrolled
            ? 'bg-surface-container-lowest text-on-surface border-b border-outline-variant'
            : 'text-on-primary'
        }`}
      >
        <Link href="/" className="text-headline-md tracking-tight whitespace-nowrap">
          GiftCityDekho
        </Link>
        <Link
          href="/my-space"
          aria-label="My space"
          className={`w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0 ${
            scrolled
              ? 'bg-surface-container-low text-on-surface'
              : 'bg-scrim/35 text-on-primary'
          }`}
        >
          <User className="w-5 h-5" aria-hidden="true" />
        </Link>
      </header>

      <main>
        {/* TOP ZONE: Full-width Swipeable 5-project Featured Carousel */}
        <section
          aria-label="Featured projects"
          className="relative w-full h-[350px] lg:h-[460px] overflow-hidden"
          onMouseEnter={() => setCarouselPaused(true)}
          onMouseLeave={() => setCarouselPaused(false)}
          onTouchStart={() => setCarouselPaused(true)}
          onTouchEnd={() => window.setTimeout(() => setCarouselPaused(false), 3000)}
        >
          <div
            ref={trackRef}
            onScroll={handleTrackScroll}
            className="flex w-full h-full overflow-x-auto snap-x snap-mandatory no-scrollbar scroll-smooth"
          >
            {slides.map((project) => (
              <Link
                key={project.slug}
                href={`/projects/${project.slug}`}
                className="relative w-full h-full shrink-0 snap-start block"
              >
                <SmartImage
                  src={project.heroImage}
                  alt={project.name}
                  fallbackLabel={project.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-scrim/85 via-scrim/30 to-scrim/25" />
                <div className="absolute bottom-20 lg:bottom-28 inset-x-0">
                  <div className="max-w-[1280px] mx-auto px-lg lg:px-8 flex flex-col gap-xs text-on-primary">
                    <div className="flex items-center gap-sm">
                      <span className="text-title-lg lg:text-[32px] lg:leading-[40px] lg:font-bold truncate">
                        {project.name}
                      </span>
                      {project.reraRegistered ? (
                        <span className="px-sm py-0.5 rounded-sm bg-success-container text-on-success-container text-label-sm shrink-0">
                          RERA
                        </span>
                      ) : null}
                    </div>
                    <p className="text-title-md lg:text-[22px] lg:leading-[28px] tabular-nums">
                      {project.priceDisplay}
                    </p>
                    <p className="text-body-sm lg:text-body-md opacity-90">
                      {project.block}, {project.zoneLabel} · {project.configSummary}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* 5 Carousel Dots */}
          <div className="absolute bottom-20 lg:bottom-28 inset-x-0 pointer-events-none">
            <div className="max-w-[1280px] mx-auto px-lg lg:px-8 flex justify-end">
              <div className="flex items-center gap-1.5 pointer-events-auto">
                {slides.map((s, idx) => (
                  <button
                    key={s.slug}
                    type="button"
                    aria-label={`Show slide ${idx + 1}: ${s.name}`}
                    onClick={() => handleDotClick(idx)}
                    className={`rounded-full transition-all ${
                      idx === slideIndex
                        ? 'w-5 h-2 bg-surface-container-lowest'
                        : 'w-2 h-2 bg-surface-container-lowest/50'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Overlapping Search Card */}
        <section className="relative z-20 -mt-16 lg:-mt-20 px-lg lg:px-8 pb-md">
          <div className="max-w-[880px] mx-auto rounded-md lg:rounded-xl bg-surface-container-lowest border border-outline-variant lg:shadow-sm p-md lg:p-6 flex flex-col gap-md">
            {/* Residential | Commercial Tabs */}
            <div
              className="grid grid-cols-2 border-b border-outline-variant"
              role="tablist"
              aria-label="Property category"
            >
              <button
                type="button"
                role="tab"
                aria-selected={category === 'residential'}
                onClick={() => {
                  setCategory('residential');
                  setTxn('buy');
                  setSlideIndex(0);
                }}
                className={`min-h-[44px] border-b-2 text-label-lg ${
                  category === 'residential'
                    ? 'border-primary text-primary'
                    : 'border-transparent text-on-surface-variant'
                }`}
              >
                Residential
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={category === 'commercial'}
                onClick={() => {
                  setCategory('commercial');
                  setTxn('buy');
                  setSlideIndex(0);
                }}
                className={`min-h-[44px] border-b-2 text-label-lg ${
                  category === 'commercial'
                    ? 'border-primary text-primary'
                    : 'border-transparent text-on-surface-variant'
                }`}
              >
                Commercial
              </button>
            </div>

            {/* Transaction Pills */}
            <div className="flex items-center gap-sm">
              <button
                type="button"
                onClick={() => setTxn('buy')}
                className={`min-h-[36px] px-md rounded-full text-label-md border ${
                  txn === 'buy'
                    ? 'bg-primary-tint text-primary border-primary'
                    : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant'
                }`}
              >
                Buy
              </button>
              <button
                type="button"
                onClick={() => setTxn('alt')}
                className={`min-h-[36px] px-md rounded-full text-label-md border ${
                  txn === 'alt'
                    ? 'bg-primary-tint text-primary border-primary'
                    : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant'
                }`}
              >
                {category === 'residential' ? 'Rent' : 'Lease'}
              </button>
            </div>

            {/* Search Input */}
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center gap-xs rounded-lg border border-outline-variant bg-surface-container-lowest pl-md pr-1 py-1 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary"
            >
              <Search className="w-5 h-5 text-on-surface-variant shrink-0" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  category === 'residential'
                    ? 'Search "2 BHK in Block 41"'
                    : 'Search "SEZ office in Block 14"'
                }
                className="flex-1 min-w-0 min-h-[36px] border-0 p-0 bg-transparent text-on-surface text-body-md placeholder:text-outline focus:outline-none focus:ring-0"
              />
              <button
                type="button"
                aria-label="Voice search"
                onClick={() => {
                  const preset =
                    category === 'residential' ? 'Block 41' : 'SEZ';
                  setQuery(preset);
                  showToast(`Listening simulated: "${preset}"`);
                }}
                className="w-9 h-9 inline-flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-low shrink-0"
              >
                <Mic className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="submit"
                aria-label="Search listings"
                className="w-10 h-10 rounded-lg bg-primary text-on-primary inline-flex items-center justify-center shrink-0"
              >
                <Search className="w-5 h-5" aria-hidden="true" />
              </button>
            </form>
          </div>
        </section>

        {/* Action Tiles (4 columns) */}
        <section aria-label="Quick categories" className="px-lg lg:px-8 py-md lg:py-8 bg-surface-container-lowest">
          <div className="max-w-[880px] mx-auto">
          {category === 'residential' ? (
            <div className="grid grid-cols-4 gap-sm text-center">
              <Link
                href="/listings?category=residential&status=New%20launch"
                className="flex flex-col items-center gap-xs py-xs"
              >
                <span className="w-12 h-12 rounded-full bg-primary-tint text-primary inline-flex items-center justify-center">
                  <Sparkles className="w-[22px] h-[22px]" aria-hidden="true" />
                </span>
                <span className="text-label-sm text-on-surface">New launches</span>
              </Link>
              <Link
                href="/listings?category=residential&status=Ready%20to%20move"
                className="flex flex-col items-center gap-xs py-xs"
              >
                <span className="w-12 h-12 rounded-full bg-primary-tint text-primary inline-flex items-center justify-center">
                  <KeyRound className="w-[22px] h-[22px]" aria-hidden="true" />
                </span>
                <span className="text-label-sm text-on-surface">Ready to move</span>
              </Link>
              <button
                type="button"
                onClick={() => setCategory('commercial')}
                className="flex flex-col items-center gap-xs py-xs"
              >
                <span className="w-12 h-12 rounded-full bg-primary-tint text-primary inline-flex items-center justify-center">
                  <Building2 className="w-[22px] h-[22px]" aria-hidden="true" />
                </span>
                <span className="text-label-sm text-on-surface">Commercial</span>
              </button>
              <Link href="/blocks" className="flex flex-col items-center gap-xs py-xs">
                <span className="w-12 h-12 rounded-full bg-primary-tint text-primary inline-flex items-center justify-center">
                  <Map className="w-[22px] h-[22px]" aria-hidden="true" />
                </span>
                <span className="text-label-sm text-on-surface">Block map</span>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-sm text-center">
              <Link
                href="/listings?category=commercial&zone=SEZ"
                className="flex flex-col items-center gap-xs py-xs"
              >
                <span className="w-12 h-12 rounded-full bg-primary-tint text-primary inline-flex items-center justify-center">
                  <Building2 className="w-[22px] h-[22px]" aria-hidden="true" />
                </span>
                <span className="text-label-sm text-on-surface">SEZ</span>
              </Link>
              <Link
                href="/listings?category=commercial&zone=DTA"
                className="flex flex-col items-center gap-xs py-xs"
              >
                <span className="w-12 h-12 rounded-full bg-primary-tint text-primary inline-flex items-center justify-center">
                  <Briefcase className="w-[22px] h-[22px]" aria-hidden="true" />
                </span>
                <span className="text-label-sm text-on-surface">DTA</span>
              </Link>
              <Link
                href="/listings?category=commercial&txn=lease"
                className="flex flex-col items-center gap-xs py-xs"
              >
                <span className="w-12 h-12 rounded-full bg-primary-tint text-primary inline-flex items-center justify-center">
                  <FileText className="w-[22px] h-[22px]" aria-hidden="true" />
                </span>
                <span className="text-label-sm text-on-surface">For lease</span>
              </Link>
              <Link
                href="/blocks?mode=commercial"
                className="flex flex-col items-center gap-xs py-xs"
              >
                <span className="w-12 h-12 rounded-full bg-primary-tint text-primary inline-flex items-center justify-center">
                  <Map className="w-[22px] h-[22px]" aria-hidden="true" />
                </span>
                <span className="text-label-sm text-on-surface">Block map</span>
              </Link>
            </div>
          )}
          </div>
        </section>

        <div className="h-2 bg-surface-container" />

        {/* New Launches Row (horizontal 85%-width overlay cards on mobile, 2-col grid on desktop) */}
        <section className="bg-surface-container-lowest py-lg lg:py-12">
          <div className="max-w-[1280px] mx-auto">
          <div className="px-lg lg:px-8 flex items-center justify-between mb-md lg:mb-6">
            <h2 className="text-headline-md lg:text-[26px] lg:leading-[32px] text-on-surface">New launches</h2>
            <Link
              href={`/listings?category=${category}&status=New%20launch`}
              className="text-label-md text-primary hover:underline"
            >
              View all
            </Link>
          </div>

          <div className="flex lg:grid lg:grid-cols-2 items-stretch gap-md lg:gap-6 overflow-x-auto lg:overflow-visible no-scrollbar px-lg lg:px-8">
            {newLaunchCards.map((project) => {
              const saved = isSaved(project.slug);
              return (
                <article
                  key={project.slug}
                  className="relative w-[85%] lg:w-auto shrink-0 rounded-md lg:rounded-xl overflow-hidden border border-outline-variant bg-surface-container-lowest"
                >
                  <span className="absolute top-sm left-sm z-10 px-sm py-0.5 rounded-sm bg-primary text-on-primary text-label-sm">
                    New launch
                  </span>
                  <button
                    type="button"
                    aria-label={saved ? `Remove ${project.name} from saved` : `Save ${project.name}`}
                    onClick={() => toggleSaved(project.slug, project.name)}
                    className={`absolute top-sm right-sm z-10 w-10 h-10 rounded-full bg-surface-container-lowest inline-flex items-center justify-center ${
                      saved ? 'text-primary' : 'text-on-surface'
                    }`}
                  >
                    <Heart
                      className="w-5 h-5"
                      fill={saved ? 'currentColor' : 'none'}
                      aria-hidden="true"
                    />
                  </button>
                  <div className="relative h-72 w-full">
                    <Link href={`/projects/${project.slug}`} className="block w-full h-full">
                      <SmartImage
                        src={project.heroImage}
                        alt={project.name}
                        fallbackLabel={project.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-scrim/90 via-scrim/45 to-transparent" />
                    </Link>
                    <div className="absolute bottom-0 inset-x-0 p-md flex flex-col gap-xs text-on-primary pointer-events-none">
                      <p className="text-title-md tabular-nums">{project.priceDisplay}</p>
                      <div className="flex items-center gap-xs">
                        <h3 className="text-title-lg truncate">{project.name}</h3>
                        {project.reraRegistered ? (
                          <span className="px-sm py-0.5 rounded-sm bg-success-container text-on-success-container text-label-sm shrink-0">
                            RERA
                          </span>
                        ) : null}
                      </div>
                      <p className="text-body-sm opacity-90 truncate">by {project.developerName}</p>
                      <p className="text-body-sm opacity-90 truncate">
                        {project.configSummary} · {project.block}, {project.zoneLabel} ·{' '}
                        {project.possessionDate}
                      </p>
                      <div className="pt-xs pointer-events-auto">
                        <button
                          type="button"
                          onClick={() => openLeadSheet(project.slug)}
                          className="min-h-[36px] px-md rounded-lg bg-surface-container-lowest text-primary text-label-md"
                        >
                          Contact
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          </div>
        </section>

        <div className="h-2 bg-surface-container" />

        {/* Blocks Section (primary tint band) */}
        <section className="bg-primary-tint py-lg lg:py-12">
          <div className="max-w-[1280px] mx-auto">
          <div className="px-lg lg:px-8 flex items-center justify-between mb-md lg:mb-6">
            <h2 className="text-headline-md lg:text-[26px] lg:leading-[32px] text-on-surface">Blocks</h2>
            <Link
              href={`/blocks?mode=${category}`}
              className="hidden lg:inline-flex text-label-md text-primary hover:underline"
            >
              Open block map →
            </Link>
          </div>

          <div className="flex lg:grid lg:grid-cols-3 items-stretch gap-md lg:gap-6 overflow-x-auto lg:overflow-visible no-scrollbar px-lg lg:px-8">
            {blockCards.map((block) => (
              <article
                key={`${category}-${block.id}`}
                className="shrink-0 w-44 lg:w-auto rounded-lg bg-surface-container-lowest border border-outline-variant p-sm lg:p-4 flex flex-col justify-between gap-sm"
              >
                <SmartImage
                  src={block.image}
                  alt={block.name}
                  fallbackLabel={block.name}
                  className="w-full h-24 lg:h-40 rounded-sm lg:rounded-md object-cover"
                />
                <div className="flex flex-col gap-xs">
                  <div className="flex items-center justify-between gap-xs">
                    <h3 className="text-title-lg text-on-surface">{block.name}</h3>
                    {category === 'commercial' && block.zoneType ? (
                      <span className="px-sm py-0.5 rounded-sm bg-primary-container text-on-primary-container text-label-sm">
                        {block.zoneType}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-body-sm text-on-surface-variant tabular-nums">
                    {block.projectCount} projects
                  </p>
                  <p className="text-title-md text-on-surface tabular-nums">
                    {formatRate(block.avgRateSqft, areaUnit)}
                  </p>
                </div>
                <Link
                  href={`/listings?block=${encodeURIComponent(block.name)}&category=${category}`}
                  className="text-label-md text-primary hover:underline"
                >
                  View properties
                </Link>
              </article>
            ))}
          </div>

          <div className="px-lg lg:hidden mt-md">
            <Link
              href={`/blocks?mode=${category}`}
              className="text-label-lg text-primary inline-flex items-center gap-xs"
            >
              Open block map →
            </Link>
          </div>
          </div>
        </section>

        <div className="h-2 bg-surface-container" />

        {/* Commercial Towers */}
        <section className="bg-surface-container-lowest py-lg lg:py-12">
          <div className="max-w-[1280px] mx-auto">
          <div className="px-lg lg:px-8 flex items-center justify-between mb-md lg:mb-6">
            <h2 className="text-headline-md lg:text-[26px] lg:leading-[32px] text-on-surface">Commercial towers</h2>
            <Link href="/listings?category=commercial" className="text-label-md text-primary hover:underline">
              View all
            </Link>
          </div>

          <div className="flex lg:grid lg:grid-cols-2 items-stretch gap-md lg:gap-6 overflow-x-auto lg:overflow-visible no-scrollbar px-lg lg:px-8">
            {commercialTowers.map((project) => (
              <Link
                key={project.slug}
                href={`/projects/${project.slug}`}
                className="shrink-0 w-64 lg:w-auto rounded-md lg:rounded-xl bg-surface-container-lowest border border-outline-variant overflow-hidden flex flex-col lg:flex-row hover:border-primary"
              >
                <SmartImage
                  src={project.heroImage}
                  alt={`${project.name} exterior`}
                  fallbackLabel={project.name}
                  className="w-full lg:w-[240px] aspect-[3/2] lg:aspect-auto lg:h-full object-cover shrink-0"
                />
                <div className="p-md flex flex-col gap-xs flex-1 justify-between">
                  <div>
                    <div className="flex items-center gap-xs mb-xs">
                      {category === 'commercial' && project.zoneType ? (
                        <span className="px-sm py-0.5 rounded-sm bg-primary-container text-on-primary-container text-label-sm">
                          {project.zoneType}
                        </span>
                      ) : null}
                      {project.reraRegistered ? (
                        <span className="px-sm py-0.5 rounded-sm bg-success-container text-on-success-container text-label-sm">
                          RERA
                        </span>
                      ) : null}
                    </div>
                    <h3 className="text-title-lg text-on-surface">{project.name}</h3>
                    <p className="text-body-sm text-on-surface-variant">
                      by {project.developerName}
                    </p>
                  </div>
                  <div className="pt-sm border-t border-outline-variant flex items-baseline justify-between gap-xs">
                    <p className="text-body-sm text-on-surface-variant tabular-nums">
                      {project.sizeDisplay}
                    </p>
                    <span className="text-title-md text-primary tabular-nums">
                      ₹{project.rateSqft.toLocaleString('en-IN')} /sf
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          </div>
        </section>

        <div className="h-2 bg-surface-container" />

        {/* Ready to Move (warm neutral band) */}
        <section className="bg-warm-band py-lg lg:py-12">
          <div className="max-w-[1280px] mx-auto px-lg lg:px-8">
          <div className="flex items-center justify-between mb-md lg:mb-6">
            <h2 className="text-headline-md lg:text-[26px] lg:leading-[32px] text-on-surface">Ready to move</h2>
            <span className="px-sm py-0.5 rounded-sm bg-success-container text-on-success-container text-label-sm">
              Immediate
            </span>
          </div>

          <div className="flex flex-col lg:grid lg:grid-cols-2 gap-md lg:gap-6">
            {readyToMoveList.map((project) => (
              <Link
                key={project.slug}
                href={`/projects/${project.slug}`}
                className="rounded-md bg-surface-container-lowest border border-outline-variant p-md flex items-center gap-md hover:border-primary"
              >
                <SmartImage
                  src={project.heroImage}
                  alt={`${project.name} thumbnail`}
                  fallbackLabel={project.monogram}
                  className="w-20 h-20 rounded-lg object-cover shrink-0"
                />
                <div className="min-w-0 flex-1 flex flex-col gap-xs">
                  <h3 className="text-title-lg text-on-surface truncate">{project.name}</h3>
                  <p className="text-body-sm text-on-surface-variant truncate">
                    by {project.developerName} · {project.configSummary}
                  </p>
                  <div className="flex items-center justify-between gap-sm">
                    <span className="text-title-md text-on-surface tabular-nums truncate">
                      {project.priceDisplay}
                    </span>
                    <span className="text-label-sm text-on-surface-variant shrink-0">
                      {project.block}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          </div>
        </section>

        {category === 'residential' ? (
          <>
            <div className="h-2 bg-surface-container" />

            {/* Developers selector with notch panel */}
            <section className="bg-surface-container-lowest py-lg lg:py-12">
              <div className="max-w-[1280px] mx-auto px-lg lg:px-8">
              <div className="flex items-center justify-between mb-md lg:mb-6">
                <h2 className="text-headline-md lg:text-[26px] lg:leading-[32px] text-on-surface">Developers</h2>
                <Link href="/developers" className="text-label-md text-primary hover:underline">
                  View all
                </Link>
              </div>

              <div className="flex lg:grid lg:grid-cols-3 items-stretch gap-sm lg:gap-6 overflow-x-auto lg:overflow-visible no-scrollbar pb-sm">
                {homeDevs.map((dev) => {
                  const active = activeDevId === dev.id;
                  return (
                    <button
                      key={dev.id}
                      type="button"
                      onClick={() => setActiveDevId(dev.id as 'sobha' | 'savvy' | 'shilp')}
                      className={`relative shrink-0 w-40 lg:w-auto rounded-lg bg-surface-container-lowest p-md lg:p-5 text-left flex flex-col gap-xs ${
                        active
                          ? 'border-2 border-primary'
                          : 'border border-outline-variant hover:border-primary/50'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-lg text-title-lg flex items-center justify-center ${
                          active
                            ? 'bg-primary-tint text-primary'
                            : 'bg-surface-container-low text-on-surface'
                        }`}
                      >
                        {dev.monogram}
                      </div>
                      <span className="text-title-lg text-on-surface truncate">{dev.shortName}</span>
                      <span className="text-body-sm text-on-surface-variant tabular-nums">
                        Est. {dev.established} · {dev.projectCount} projects
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Notch + Selected Developer's Projects */}
              <div className="relative mt-sm rounded-lg bg-surface-container-low border border-outline-variant p-md lg:p-6">
                <div
                  className="lg:hidden w-3 h-3 bg-surface-container-low border-l border-t border-outline-variant rotate-45 absolute -top-1.5 transition-all"
                  style={{
                    left:
                      activeDevId === 'sobha' ? '3rem' : activeDevId === 'savvy' ? '12.5rem' : '19rem',
                  }}
                />
                <div className="flex flex-col lg:grid lg:grid-cols-2 lg:gap-6">
                  {activeDevProjects.map((project, idx) => (
                    <Link
                      key={project.slug}
                      href={`/projects/${project.slug}`}
                      className={`flex items-center justify-between py-xs lg:py-sm lg:px-md lg:rounded-lg lg:bg-surface-container-lowest lg:border lg:border-outline-variant lg:hover:border-primary ${
                        idx < activeDevProjects.length - 1
                          ? 'border-b border-outline-variant pb-sm mb-xs lg:mb-0'
                          : ''
                      }`}
                    >
                      <span className="text-title-sm lg:text-title-lg text-on-surface hover:text-primary">
                        {project.name}
                      </span>
                      <span className="text-title-sm text-primary tabular-nums">
                        {project.category === 'commercial' && project.slug === 'gift-one-tower'
                          ? '₹9,500 /sq ft'
                          : `${project.priceShort}+`}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
              </div>
            </section>
          </>
        ) : null}

        <div className="h-2 bg-surface-container" />

        <MobileFooter />
      </main>

      <BackToTopButton />
      <BottomTabBar />
    </AppShell>
  );
}
