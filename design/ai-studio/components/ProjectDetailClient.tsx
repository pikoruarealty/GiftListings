'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Search,
  Heart,
  Share2,
  Phone,
  MessageCircle,
  Camera,
  ShieldCheck,
  Info,
  X,
  MapPin,
  FileText,
  Download,
  ChevronDown,
  ChevronRight,
  Calendar,
  CheckCircle2,
  ZoomIn,
  ThumbsUp,
  ThumbsDown,
  Waves,
  Dumbbell,
  Building2,
  Zap,
  Car,
  Shield,
  Trees,
  BatteryCharging,
  Sparkles,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  PROJECTS,
  DEVELOPERS,
  formatArea,
  formatAreaRange,
  formatRate,
  type Project,
} from '@/lib/data';
import { useApp } from '@/components/AppProvider';
import { AppShell } from '@/components/AppShell';
import { DesktopHeader } from '@/components/DesktopHeader';
import { MobileFooter } from '@/components/MobileFooter';
import { BackToTopButton } from '@/components/BackToTopButton';
import { SmartImage } from '@/components/SmartImage';

interface ProjectDetailClientProps {
  project: Project;
}

const NAV_SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'units', label: 'Units' },
  { id: 'plans', label: 'Plans' },
  { id: 'amenities', label: 'Amenities' },
  { id: 'location', label: 'Location' },
  { id: 'developer', label: 'Developer' },
  { id: 'faqs', label: 'FAQs' },
] as const;

const PAYMENT_MILESTONES = [
  { stage: 'On booking confirmation', pct: '10%' },
  { stage: 'Agreement for sale execution', pct: '10%' },
  { stage: 'Completion of plinth & podium', pct: '15%' },
  { stage: 'Superstructure slab milestones', pct: '40%' },
  { stage: 'Internal finishing & MEP', pct: '20%' },
  { stage: 'Offer of possession', pct: '5%' },
];

function getAmenityIcon(name: string) {
  const key = name.toLowerCase();
  if (key.includes('pool')) return Waves;
  if (key.includes('gym')) return Dumbbell;
  if (key.includes('ev')) return Zap;
  if (key.includes('park')) return Car;
  if (key.includes('security')) return Shield;
  if (key.includes('power')) return BatteryCharging;
  if (key.includes('podium') || key.includes('deck')) return Trees;
  if (key.includes('club')) return Sparkles;
  return Building2;
}

export function ProjectDetailClient({ project }: ProjectDetailClientProps) {
  const router = useRouter();
  const {
    isSaved,
    toggleSaved,
    addRecent,
    areaUnit,
    setAreaUnit,
    openLeadSheet,
    openSiteVisitSheet,
    showToast,
  } = useApp();

  const saved = isSaved(project.slug);
  const developer = DEVELOPERS.find((d) => d.id === project.developerId);
  const developerSlug = developer?.slug ?? 'sobha-limited';

  const [heroIdx, setHeroIdx] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('overview');

  const [showReraTip, setShowReraTip] = useState(false);
  const [showRateTip, setShowRateTip] = useState(false);
  const [showDensityTip, setShowDensityTip] = useState(false);
  const [highlightsExpanded, setHighlightsExpanded] = useState(false);
  const [unitFilter, setUnitFilter] = useState<string>('All');
  const [planFilter, setPlanFilter] = useState<string>('All');
  const [zoomPlan, setZoomPlan] = useState<{ title: string; image: string; price: string } | null>(
    null
  );
  const [paymentSheetOpen, setPaymentSheetOpen] = useState(false);
  const [plansFeedback, setPlansFeedback] = useState<'yes' | 'no' | null>(null);
  const [amenitiesFeedback, setAmenitiesFeedback] = useState<'yes' | 'no' | null>(null);
  const [openSpecIdx, setOpenSpecIdx] = useState<number | null>(0);
  const [mapUnlocked, setMapUnlocked] = useState(false);
  const [devExpanded, setDevExpanded] = useState(true);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [showAllFaqs, setShowAllFaqs] = useState(false);

  const galleryImages = project.gallery.length > 0 ? project.gallery : [project.heroImage];
  const heroThumbs = [
    { label: 'Elevation', src: galleryImages[0] ?? project.heroImage },
    { label: 'Interiors', src: galleryImages[1] ?? project.heroImage },
    { label: 'Amenities', src: galleryImages[2] ?? project.heroImage },
    { label: 'Site plan', src: galleryImages[3] ?? project.heroImage },
    { label: 'Brochure', src: galleryImages[0] ?? project.heroImage, isBrochure: true },
  ];

  // Record visit in device-local history
  useEffect(() => {
    addRecent(project.slug);
  }, [project.slug, addRecent]);

  // Scroll listener for sticky header transition & scroll-spy
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY >= 260);
      let current = 'overview';
      for (const sec of NAV_SECTIONS) {
        const el = document.getElementById(sec.id);
        if (el) {
          const top = el.getBoundingClientRect().top;
          if (top <= 140) current = sec.id;
        }
      }
      setActiveSection(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const unitGroups = useMemo(
    () => ['All', ...Array.from(new Set(project.units.map((u) => u.shortLabel)))],
    [project.units]
  );

  const planGroups = useMemo(
    () => ['All', ...Array.from(new Set(project.floorPlans.map((fp) => fp.group)))],
    [project.floorPlans]
  );

  const visibleUnits =
    unitFilter === 'All'
      ? project.units
      : project.units.filter((u) => u.shortLabel === unitFilter);

  const visiblePlans =
    planFilter === 'All'
      ? project.floorPlans
      : project.floorPlans.filter((fp) => fp.group === planFilter);

  const moreByDeveloper = useMemo(
    () => PROJECTS.filter((p) => p.developerId === project.developerId && p.slug !== project.slug),
    [project.developerId, project.slug]
  );

  const nearbyProjects = useMemo(
    () => PROJECTS.filter((p) => p.slug !== project.slug && p.category === project.category).slice(0, 3),
    [project.slug, project.category]
  );

  const visibleFaqs = showAllFaqs ? project.faqs : project.faqs.slice(0, 3);

  const handleShare = async () => {
    try {
      if (navigator.clipboard && typeof window !== 'undefined') {
        await navigator.clipboard.writeText(window.location.href);
        showToast('Project link copied');
      } else {
        showToast('Link ready to share');
      }
    } catch {
      showToast('Project link copied');
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - 112;
    window.scrollTo({ top: y, behavior: 'smooth' });
  };

  return (
    <AppShell className="flex flex-col pb-24 lg:pb-0">
      <DesktopHeader />

      {/* Mobile Top Overlay / Collapsed Sticky Header */}
      <header
        className={`lg:hidden fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] z-40 transition-colors duration-200 ${
          scrolled
            ? 'bg-surface-container-lowest border-b border-outline-variant shadow-sm'
            : 'bg-gradient-to-b from-scrim/60 to-transparent'
        }`}
      >
        <div className="h-14 px-sm flex items-center gap-xs">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Go back"
            className={`w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0 ${
              scrolled
                ? 'text-on-surface hover:bg-surface-container-low'
                : 'bg-scrim/40 text-surface-container-lowest'
            }`}
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>

          {scrolled ? (
            <div className="min-w-0 flex-1">
              <p className="text-title-sm font-bold text-on-surface truncate">{project.name}</p>
              <p className="text-label-sm text-on-surface-variant truncate tabular-nums">
                {project.priceOnRequest ? 'Price on request' : project.priceDisplay}
              </p>
            </div>
          ) : (
            <Link
              href="/search"
              className="flex-1 min-w-0 h-9 px-md rounded-full bg-surface-container-lowest/95 text-on-surface-variant flex items-center gap-xs text-body-sm"
            >
              <Search className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              <span className="truncate">Search GIFT City...</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => toggleSaved(project.slug, project.name)}
            aria-label={saved ? 'Remove from saved' : 'Save project'}
            className={`w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0 ${
              scrolled
                ? 'text-on-surface hover:bg-surface-container-low'
                : 'bg-scrim/40 text-surface-container-lowest'
            }`}
          >
            <Heart
              className="w-5 h-5"
              fill={saved ? '#0E5E6F' : 'none'}
              stroke={saved ? '#0E5E6F' : 'currentColor'}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Share project"
            className={`w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0 ${
              scrolled
                ? 'text-on-surface hover:bg-surface-container-low'
                : 'bg-scrim/40 text-surface-container-lowest'
            }`}
          >
            <Share2 className="w-[18px] h-[18px]" aria-hidden="true" />
          </button>

          {scrolled ? (
            <button
              type="button"
              onClick={() => openLeadSheet(project.slug)}
              aria-label="Call advisor"
              className="w-9 h-9 rounded-full bg-primary text-on-primary inline-flex items-center justify-center shrink-0"
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </header>

      {/* Desktop Breadcrumb & Hero Gallery Mosaic */}
      <div className="hidden lg:block max-w-[1280px] mx-auto w-full px-8 pt-6 pb-4">
        <div className="flex items-center justify-between gap-4 mb-4">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-body-sm text-on-surface-variant">
            <Link href="/" className="hover:text-primary">Home</Link>
            <span>/</span>
            <Link href={`/listings?category=${project.category}`} className="hover:text-primary capitalize">
              {project.category}
            </Link>
            <span>/</span>
            <span className="text-on-surface font-medium truncate">{project.name}</span>
          </nav>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleSaved(project.slug, project.name)}
              className={`h-9 px-3.5 rounded-lg border text-label-sm inline-flex items-center gap-1.5 ${
                saved ? 'border-primary bg-primary-tint text-primary' : 'border-outline-variant bg-surface-container-lowest text-on-surface'
              }`}
            >
              <Heart className="w-4 h-4" fill={saved ? '#0E5E6F' : 'none'} stroke={saved ? '#0E5E6F' : 'currentColor'} aria-hidden="true" />
              <span>{saved ? 'Saved' : 'Save'}</span>
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="h-9 px-3.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface text-label-sm inline-flex items-center gap-1.5"
            >
              <Share2 className="w-4 h-4" aria-hidden="true" />
              <span>Share</span>
            </button>
          </div>
        </div>

        <div className="relative grid grid-cols-4 grid-rows-2 gap-3 h-[420px] rounded-2xl overflow-hidden border border-outline-variant">
          <Link href={`/projects/${project.slug}/gallery`} className="col-span-2 row-span-2 relative overflow-hidden bg-surface-container-low">
            <SmartImage src={galleryImages[0] ?? project.heroImage} alt={project.name} className="w-full h-full object-cover hover:scale-[1.02] transition-transform" fallbackLabel={project.name} />
          </Link>
          {[1, 2, 3, 4].map((idx) => (
            <Link key={idx} href={`/projects/${project.slug}/gallery`} className="relative overflow-hidden bg-surface-container-low">
              <SmartImage
                src={galleryImages[idx % galleryImages.length] ?? project.heroImage}
                alt={`${project.name} view ${idx + 1}`}
                className="w-full h-full object-cover hover:scale-[1.02] transition-transform"
                fallbackLabel={project.monogram}
              />
            </Link>
          ))}
          <Link
            href={`/projects/${project.slug}/gallery`}
            className="absolute bottom-4 right-4 h-10 px-4 rounded-lg bg-surface-container-lowest text-on-surface text-label-md font-bold shadow-sm border border-outline-variant inline-flex items-center gap-2 hover:border-primary"
          >
            <Camera className="w-4 h-4" aria-hidden="true" />
            <span>View all {project.photoCount || galleryImages.length} photos</span>
          </Link>
        </div>
      </div>

      {/* Mobile Hero Photo */}
      <div className="lg:hidden relative h-[270px] bg-surface-container-low overflow-hidden">
        <SmartImage
          src={galleryImages[heroIdx] ?? project.heroImage}
          alt={project.name}
          className="w-full h-full object-cover"
          fallbackLabel={project.name}
        />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-scrim/70 to-transparent pointer-events-none" />

        {/* Dots */}
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
          {galleryImages.slice(0, 5).map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setHeroIdx(idx)}
              aria-label={`View photo ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all ${
                heroIdx === idx ? 'w-5 bg-surface-container-lowest' : 'w-1.5 bg-surface-container-lowest/60'
              }`}
            />
          ))}
        </div>

        {/* Counter badge to Gallery */}
        <Link
          href={`/projects/${project.slug}/gallery`}
          className="absolute bottom-9 right-4 px-sm py-1 rounded-sm bg-scrim/75 text-surface-container-lowest text-label-sm inline-flex items-center gap-1 tabular-nums"
        >
          <Camera className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{project.photoCount || galleryImages.length} photos</span>
        </Link>
      </div>

      {/* Desktop 2-Column Body Wrapper */}
      <div className="lg:max-w-[1280px] lg:mx-auto lg:w-full lg:px-8 lg:py-6 lg:flex lg:items-start lg:gap-8">
      {/* Overlapping Main Sheet (mobile) / Main Left Column (desktop) */}
      <div className="-mt-6 lg:mt-0 relative z-10 rounded-t-2xl lg:rounded-none bg-surface pt-md lg:pt-0 flex flex-col lg:flex-1 lg:min-w-0">
        {/* Labeled Thumbnail Strip (mobile only) */}
        <div className="lg:hidden px-lg pb-md flex gap-sm overflow-x-auto no-scrollbar">
          {heroThumbs.map((thumb, idx) =>
            thumb.isBrochure ? (
              <button
                key={thumb.label}
                type="button"
                onClick={() => openLeadSheet(project.slug, { mode: 'brochure' })}
                className="shrink-0 w-[68px] flex flex-col items-center gap-1"
              >
                <span className="w-[68px] h-12 rounded-md border border-primary/40 bg-primary-tint text-primary inline-flex items-center justify-center">
                  <FileText className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="text-label-sm text-on-surface-variant truncate w-full text-center">
                  {thumb.label}
                </span>
              </button>
            ) : (
              <Link
                key={thumb.label}
                href={`/projects/${project.slug}/gallery?cat=${encodeURIComponent(thumb.label)}`}
                className="shrink-0 w-[68px] flex flex-col items-center gap-1"
              >
                <span
                  className={`w-[68px] h-12 rounded-md overflow-hidden border block ${
                    idx === heroIdx ? 'border-primary' : 'border-outline-variant'
                  }`}
                >
                  <SmartImage
                    src={thumb.src}
                    alt={thumb.label}
                    className="w-full h-full object-cover"
                    fallbackLabel={thumb.label}
                  />
                </span>
                <span className="text-label-sm text-on-surface-variant truncate w-full text-center">
                  {thumb.label}
                </span>
              </Link>
            )
          )}
        </div>

        {/* Title, Status & RERA Block */}
        <section id="overview" className="px-lg pb-lg flex flex-col gap-md">
          <div className="flex items-center gap-xs flex-wrap">
            {project.badge ? (
              <span className="px-sm py-0.5 rounded-sm bg-primary text-on-primary text-label-sm font-bold">
                {project.badge}
              </span>
            ) : null}
            {project.zoneType ? (
              <span
                className={`px-sm py-0.5 rounded-sm text-label-sm font-bold ${
                  project.zoneType === 'Unconfirmed'
                    ? 'bg-warning-container text-on-warning-container'
                    : 'bg-primary-tint text-primary'
                }`}
              >
                {project.zoneType === 'Unconfirmed' ? 'Zone pending' : project.zoneType}
              </span>
            ) : null}
            <span className="text-label-sm text-on-surface-variant">{project.updatedAgo}</span>
          </div>

          <div className="flex items-start gap-md">
            <div className="w-12 h-12 rounded-lg bg-primary-tint border border-outline-variant text-primary text-title-lg font-bold flex items-center justify-center shrink-0">
              {project.monogram}
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-headline-md text-on-surface">{project.name}</h1>
              <p className="text-body-sm text-on-surface-variant">
                {project.block}, {project.zoneLabel}, GIFT City, Gandhinagar
              </p>
              <Link
                href={`/developers/${developerSlug}`}
                className="inline-flex items-center gap-0.5 text-label-md text-primary mt-0.5 hover:underline"
              >
                <span>By {project.developerName}</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* RERA Verification Row */}
          <div className="flex flex-col gap-xs">
            <button
              type="button"
              onClick={() => setShowReraTip((v) => !v)}
              className="self-start h-8 px-sm rounded-sm bg-success-container text-on-success-container text-label-sm inline-flex items-center gap-1"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>RERA registered · Verify ID</span>
              <Info className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            {showReraTip ? (
              <div className="rounded-md bg-surface-container-low border border-outline-variant p-sm text-label-sm text-on-surface-variant">
                <p className="font-bold text-on-surface">Gujarat RERA Registration</p>
                <p className="tabular-nums break-all mt-0.5">{project.reraId}</p>
                <p className="mt-1">Permit: {project.permitId}</p>
              </div>
            ) : null}
          </div>

          {/* Price Block + Area Unit Segmented Toggle */}
          <div className="rounded-lg bg-surface-container-lowest border border-outline-variant p-md flex flex-col gap-sm">
            <div className="flex items-start justify-between gap-sm">
              <div className="min-w-0">
                <p className="text-label-sm text-on-surface-variant">Indicative price range</p>
                <p className="text-headline-md text-on-surface tabular-nums">
                  {project.priceOnRequest ? 'Price on request' : project.priceDisplay}
                </p>
              </div>
              <div className="inline-flex rounded-full border border-outline-variant bg-surface-container-low p-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setAreaUnit('sqft')}
                  className={`h-7 px-sm rounded-full text-label-sm ${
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
                  className={`h-7 px-sm rounded-full text-label-sm ${
                    areaUnit === 'sqm'
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant'
                  }`}
                >
                  sq m
                </button>
              </div>
            </div>

            <div className="flex items-center gap-xs text-body-sm text-on-surface-variant">
              <span className="tabular-nums font-medium text-on-surface">
                {formatRate(project.rateSqft, areaUnit)}
              </span>
              <span>· Base rate</span>
              <button
                type="button"
                onClick={() => setShowRateTip((v) => !v)}
                aria-label="Rate calculation info"
                className="text-primary"
              >
                <Info className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            {showRateTip ? (
              <p className="text-label-sm text-on-surface-variant bg-primary-tint rounded-md p-sm">
                Indicative base rate excludes GST, stamp duty, registration, PLC, and club charges.
              </p>
            ) : null}

            <div className="pt-sm border-t border-outline-variant flex items-center justify-between gap-sm">
              <div className="min-w-0">
                <p className="text-label-md font-bold text-on-surface">{project.emiHeadline}</p>
                <p className="text-label-sm text-on-surface-variant">{project.emiSubline}</p>
              </div>
              <button
                type="button"
                onClick={() => openSiteVisitSheet(project.slug)}
                className="shrink-0 h-9 px-sm rounded-lg border border-primary text-primary text-label-sm inline-flex items-center gap-1"
              >
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Site visit</span>
              </button>
            </div>
          </div>

          {/* Summary Stat Card */}
          <div className="grid grid-cols-3 gap-sm rounded-lg border border-outline-variant bg-surface-container-lowest p-md">
            <div>
              <p className="text-label-sm text-on-surface-variant">Configs</p>
              <p className="text-title-sm font-bold text-on-surface">{project.configSummary}</p>
            </div>
            <div>
              <p className="text-label-sm text-on-surface-variant">Possession</p>
              <p className="text-title-sm font-bold text-on-surface">{project.possessionDate}</p>
            </div>
            <div className="flex flex-col items-end justify-center">
              <button
                type="button"
                onClick={() => scrollToSection('location')}
                className="h-9 px-sm rounded-lg bg-primary-tint text-primary text-label-sm inline-flex items-center gap-1"
              >
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Map view</span>
              </button>
            </div>
          </div>
        </section>

        {/* Sticky Scroll-Spy Chip Nav */}
        <nav
          aria-label="Project sections"
          className="sticky top-14 lg:top-[68px] z-30 bg-surface-container-lowest border-y border-outline-variant lg:border lg:rounded-xl px-lg lg:px-4 py-sm flex items-center gap-xs overflow-x-auto no-scrollbar"
        >
          {NAV_SECTIONS.map((sec) => {
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => scrollToSection(sec.id)}
                className={`shrink-0 h-8 px-md rounded-full text-label-md border ${
                  active
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant'
                }`}
              >
                {sec.label}
              </button>
            );
          })}
        </nav>

        {/* Available Units */}
        <section id="units" className="px-lg py-lg flex flex-col gap-md">
          <div className="flex items-center justify-between">
            <h2 className="text-headline-md text-on-surface">Available units</h2>
            <span className="text-label-sm text-on-surface-variant">{project.unitsTotal}</span>
          </div>

          {unitGroups.length > 2 ? (
            <div className="flex items-center gap-xs overflow-x-auto no-scrollbar">
              {unitGroups.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setUnitFilter(g)}
                  className={`shrink-0 h-8 px-md rounded-full text-label-md border ${
                    unitFilter === g
                      ? 'bg-primary-tint border-primary text-primary'
                      : 'bg-surface-container-lowest border-outline-variant text-on-surface-variant'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          ) : null}

          <div className="flex flex-col gap-sm">
            {visibleUnits.map((unit) => (
              <div
                key={unit.id}
                className="rounded-lg border border-outline-variant bg-surface-container-lowest p-md flex flex-col gap-sm"
              >
                <div className="flex items-start justify-between gap-sm">
                  <div>
                    <div className="flex items-center gap-xs">
                      <p className="text-title-lg text-on-surface">{unit.label}</p>
                      <span className="px-2 py-0.5 rounded-sm bg-primary-tint text-primary text-label-sm">
                        {unit.tag}
                      </span>
                    </div>
                    <p className="text-body-sm text-on-surface-variant tabular-nums">
                      {formatAreaRange(unit.sqftMin, unit.sqftMax, areaUnit)} · {unit.areaBasis}
                      {unit.floorNote ? ` · ${unit.floorNote}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-sm pt-xs border-t border-outline-variant">
                  <div>
                    <p className="text-title-sm font-bold text-on-surface tabular-nums">
                      {unit.priceDisplay}
                    </p>
                    <p className="text-label-sm text-on-surface-variant tabular-nums">
                      {formatRate(unit.rateSqft, areaUnit)}
                    </p>
                  </div>
                  <div className="flex items-center gap-xs">
                    <button
                      type="button"
                      onClick={() =>
                        openLeadSheet(project.slug, {
                          presetConfig: unit.shortLabel,
                          mode: 'whatsapp',
                        })
                      }
                      aria-label={`WhatsApp about ${unit.label}`}
                      className="w-10 h-10 rounded-lg border border-success text-success inline-flex items-center justify-center"
                    >
                      <MessageCircle className="w-[18px] h-[18px]" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openLeadSheet(project.slug, { presetConfig: unit.shortLabel })
                      }
                      className="h-10 px-md rounded-lg bg-primary text-on-primary text-label-md inline-flex items-center gap-xs"
                    >
                      <Phone className="w-4 h-4" aria-hidden="true" />
                      <span>Call</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Highlights Tint Band */}
        <section className="bg-primary-tint px-lg py-lg border-y border-outline-variant flex flex-col gap-md">
          <h2 className="text-headline-md text-on-surface">Project highlights</h2>
          <ul className="flex flex-col gap-sm">
            {(highlightsExpanded ? project.highlights : project.highlights.slice(0, 3)).map(
              (item) => (
                <li key={item} className="flex items-start gap-sm text-body-sm text-on-surface">
                  <CheckCircle2
                    className="w-4 h-4 text-primary shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              )
            )}
          </ul>
          {project.highlights.length > 3 ? (
            <button
              type="button"
              onClick={() => setHighlightsExpanded((v) => !v)}
              className="self-start text-label-md text-primary underline"
            >
              {highlightsExpanded ? 'Show less' : 'Read more'}
            </button>
          ) : null}
        </section>

        {/* Project Overview 8-item grid */}
        <section className="px-lg py-lg flex flex-col gap-md">
          <h2 className="text-headline-md text-on-surface">Project overview</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-sm">
            {[
              { label: 'Project area', value: project.projectArea },
              { label: 'Total units', value: project.unitsTotal },
              { label: 'Towers', value: project.towersCount },
              { label: 'Floors', value: project.floorsCount },
              { label: 'Launch date', value: project.launchDate },
              { label: 'Possession', value: project.possessionDate },
              { label: 'Property type', value: project.propertyType },
              { label: 'Zone', value: `${project.zoneLabel}${project.zoneType ? ` · ${project.zoneType}` : ''}` },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-outline-variant bg-surface-container-lowest p-md"
              >
                <p className="text-label-sm text-on-surface-variant">{item.label}</p>
                <p className="text-title-sm font-bold text-on-surface mt-0.5">{item.value}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Master Plan Warm Band */}
        <section className="bg-warm-band border-y border-outline-variant px-lg py-lg flex flex-col gap-md">
          <div className="flex items-center justify-between gap-sm">
            <h2 className="text-headline-md text-on-surface">Master plan &amp; towers</h2>
            <button
              type="button"
              onClick={() => setShowDensityTip((v) => !v)}
              aria-label="Density note"
              className="text-primary"
            >
              <Info className="w-[18px] h-[18px]" aria-hidden="true" />
            </button>
          </div>
          {showDensityTip ? (
            <p className="text-label-sm text-on-surface-variant bg-surface-container-lowest border border-outline-variant rounded-md p-sm">
              {project.densityText}
            </p>
          ) : null}

          <div className="flex gap-sm overflow-x-auto no-scrollbar">
            {project.towers.map((tower) => (
              <div
                key={tower.name}
                className="shrink-0 w-[260px] rounded-lg border border-outline-variant bg-surface-container-lowest p-md flex flex-col gap-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-title-lg text-on-surface">{tower.name}</p>
                  <span className="px-2 py-0.5 rounded-sm bg-primary-tint text-primary text-label-sm">
                    {tower.status}
                  </span>
                </div>
                <p className="text-body-sm text-on-surface-variant">{tower.phaseNote}</p>
                <div>
                  <div className="flex items-center justify-between text-label-sm mb-1">
                    <span className="text-on-surface-variant">{tower.milestone}</span>
                    <span className="font-bold text-primary tabular-nums">{tower.progress}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-container-high overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${tower.progress}%` }}
                    />
                  </div>
                </div>
                <p className="text-label-sm text-on-surface-variant tabular-nums">
                  Completion: {tower.completion} · {tower.rera}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Floor Plans & Pricing */}
        <section id="plans" className="px-lg py-lg flex flex-col gap-md">
          <h2 className="text-headline-md text-on-surface">Floor plans &amp; pricing</h2>

          {planGroups.length > 2 ? (
            <div className="flex items-center gap-xs overflow-x-auto no-scrollbar">
              {planGroups.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setPlanFilter(g)}
                  className={`shrink-0 h-8 px-md rounded-full text-label-md border ${
                    planFilter === g
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          ) : null}

          <div className="flex gap-sm overflow-x-auto no-scrollbar">
            {visiblePlans.map((plan) => (
              <div
                key={plan.id}
                className="shrink-0 w-[264px] rounded-lg border border-outline-variant bg-surface-container-lowest overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() =>
                    setZoomPlan({
                      title: plan.title,
                      image: plan.image,
                      price: plan.priceDisplay,
                    })
                  }
                  className="relative w-full h-[160px] bg-surface-container-low block"
                >
                  <SmartImage
                    src={plan.image}
                    alt={plan.title}
                    className="w-full h-full object-cover"
                    fallbackLabel={plan.title}
                  />
                  <span className="absolute bottom-2 right-2 px-2 py-1 rounded-sm bg-scrim/70 text-surface-container-lowest text-label-sm inline-flex items-center gap-1">
                    <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Tap to zoom</span>
                  </span>
                </button>
                <div className="p-md flex flex-col gap-xs">
                  <p className="text-title-lg text-on-surface">{plan.title}</p>
                  <p className="text-body-sm text-on-surface-variant tabular-nums">
                    {formatArea(plan.sqft, areaUnit)} · {plan.possession}
                  </p>
                  <div className="pt-xs flex items-center justify-between gap-sm">
                    <span className="text-title-sm font-bold text-on-surface tabular-nums">
                      {plan.priceDisplay}
                    </span>
                    <button
                      type="button"
                      onClick={() => openLeadSheet(project.slug, { presetConfig: plan.group })}
                      className="text-label-md text-primary underline"
                    >
                      Cost sheet
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-lg bg-surface-container-low p-md flex items-center justify-between gap-sm">
            <span className="text-body-sm text-on-surface">Were these floor plans helpful?</span>
            <div className="flex items-center gap-xs">
              <button
                type="button"
                onClick={() => {
                  setPlansFeedback('yes');
                  showToast('Thanks for your feedback');
                }}
                className={`h-8 px-sm rounded-full border text-label-sm inline-flex items-center gap-1 ${
                  plansFeedback === 'yes'
                    ? 'border-primary bg-primary-tint text-primary'
                    : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant'
                }`}
              >
                <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Yes</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlansFeedback('no');
                  showToast('Thanks — we will add more details');
                }}
                className={`h-8 px-sm rounded-full border text-label-sm inline-flex items-center gap-1 ${
                  plansFeedback === 'no'
                    ? 'border-primary bg-primary-tint text-primary'
                    : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant'
                }`}
              >
                <ThumbsDown className="w-3.5 h-3.5" aria-hidden="true" />
                <span>No</span>
              </button>
            </div>
          </div>
        </section>

        {/* Payment Plan Tint Band */}
        <section className="bg-primary-tint border-y border-outline-variant px-lg py-lg flex flex-col gap-md">
          <div>
            <h2 className="text-headline-md text-on-surface">Payment plan</h2>
            <p className="text-body-sm text-on-surface-variant mt-xs">
              Construction-linked schedule approved for Gujarat RERA escrow milestones.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-sm">
            <div className="rounded-lg bg-surface-container-lowest border border-outline-variant p-sm text-center">
              <p className="text-title-lg text-primary tabular-nums">10%</p>
              <p className="text-label-sm text-on-surface-variant">Booking</p>
            </div>
            <div className="rounded-lg bg-surface-container-lowest border border-outline-variant p-sm text-center">
              <p className="text-title-lg text-primary tabular-nums">85%</p>
              <p className="text-label-sm text-on-surface-variant">Linked slabs</p>
            </div>
            <div className="rounded-lg bg-surface-container-lowest border border-outline-variant p-sm text-center">
              <p className="text-title-lg text-primary tabular-nums">5%</p>
              <p className="text-label-sm text-on-surface-variant">Possession</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPaymentSheetOpen(true)}
            className="min-h-[44px] rounded-lg border border-primary bg-surface-container-lowest text-primary text-label-lg"
          >
            View payment breakup
          </button>
        </section>

        {/* Amenities & Specifications */}
        <section id="amenities" className="px-lg py-lg flex flex-col gap-lg">
          <div className="flex flex-col gap-md">
            <h2 className="text-headline-md text-on-surface">Amenities</h2>
            <div className="grid grid-cols-3 lg:grid-cols-4 gap-sm">
              {project.amenities.map((am) => {
                const Icon = getAmenityIcon(am);
                return (
                  <div
                    key={am}
                    className="rounded-lg border border-outline-variant bg-surface-container-lowest p-sm flex flex-col items-center text-center gap-xs"
                  >
                    <span className="w-9 h-9 rounded-full bg-primary-tint text-primary inline-flex items-center justify-center">
                      <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                    </span>
                    <span className="text-label-sm text-on-surface leading-tight">{am}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-sm">
            <h3 className="text-title-lg text-on-surface">Specifications</h3>
            <div className="divide-y divide-outline-variant border-y border-outline-variant">
              {project.specs.map((spec, idx) => {
                const open = openSpecIdx === idx;
                return (
                  <div key={spec.title} className="py-sm">
                    <button
                      type="button"
                      onClick={() => setOpenSpecIdx(open ? null : idx)}
                      className="w-full min-h-[44px] flex items-center justify-between gap-sm text-left"
                    >
                      <div>
                        <p className="text-title-sm font-bold text-on-surface">{spec.title}</p>
                        <p className="text-label-sm text-on-surface-variant">{spec.summary}</p>
                      </div>
                      <ChevronDown
                        className={`w-5 h-5 text-on-surface-variant shrink-0 transition-transform ${
                          open ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {open ? (
                      <p className="pb-xs text-body-sm text-on-surface-variant">{spec.detail}</p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg bg-surface-container-low p-md flex items-center justify-between gap-sm">
            <span className="text-body-sm text-on-surface">Useful amenity list?</span>
            <div className="flex items-center gap-xs">
              <button
                type="button"
                onClick={() => {
                  setAmenitiesFeedback('yes');
                  showToast('Feedback noted');
                }}
                className={`h-8 px-sm rounded-full border text-label-sm inline-flex items-center gap-1 ${
                  amenitiesFeedback === 'yes'
                    ? 'border-primary bg-primary-tint text-primary'
                    : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant'
                }`}
              >
                <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Yes</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAmenitiesFeedback('no');
                  showToast('Feedback noted');
                }}
                className={`h-8 px-sm rounded-full border text-label-sm inline-flex items-center gap-1 ${
                  amenitiesFeedback === 'no'
                    ? 'border-primary bg-primary-tint text-primary'
                    : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant'
                }`}
              >
                <ThumbsDown className="w-3.5 h-3.5" aria-hidden="true" />
                <span>No</span>
              </button>
            </div>
          </div>
        </section>

        {/* Legal Documents */}
        <section
          id="legal-docs"
          className="px-lg py-lg border-t border-outline-variant flex flex-col gap-md"
        >
          <h2 className="text-headline-md text-on-surface">Legal &amp; RERA documents</h2>
          <div className="flex flex-col gap-sm">
            {[
              { title: 'Gujarat RERA Certificate', meta: project.reraId },
              { title: 'Commencement / Permit Approval', meta: project.permitId },
              { title: 'Terms, Privacy & Advisory Disclaimer', meta: 'Updated 20 Dec 2026' },
            ].map((doc) => (
              <button
                key={doc.title}
                type="button"
                onClick={() => showToast(`${doc.title} verified on record`)}
                className="rounded-lg border border-outline-variant bg-surface-container-lowest p-md flex items-center justify-between gap-sm text-left hover:border-primary"
              >
                <div className="flex items-center gap-sm min-w-0">
                  <FileText className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-title-sm font-bold text-on-surface truncate">{doc.title}</p>
                    <p className="text-label-sm text-on-surface-variant truncate tabular-nums">
                      {doc.meta}
                    </p>
                  </div>
                </div>
                <Download className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>

        {/* Location Tint Band */}
        <section
          id="location"
          className="bg-primary-tint border-y border-outline-variant px-lg py-lg flex flex-col gap-md"
        >
          <h2 className="text-headline-md text-on-surface">Location &amp; landmarks</h2>

          {/* Click-to-view schematic map gate */}
          <div className="relative h-[180px] rounded-lg border border-outline-variant bg-surface-container-lowest overflow-hidden">
            {mapUnlocked ? (
              <div className="w-full h-full relative bg-primary-tint/60">
                <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-50 pointer-events-none">
                  <div className="border-r border-b border-primary/20" />
                  <div className="border-r border-b border-primary/20" />
                  <div className="border-b border-primary/20" />
                  <div className="border-r border-b border-primary/20" />
                  <div className="border-r border-b border-primary/20" />
                  <div className="border-b border-primary/20" />
                  <div className="border-r border-primary/20" />
                  <div className="border-r border-primary/20" />
                  <div />
                </div>
                <div
                  style={{ top: project.mapPos.top, left: project.mapPos.left }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5"
                >
                  <span className="px-sm py-1 rounded-full bg-primary text-on-primary text-label-sm font-bold shadow-sm whitespace-nowrap">
                    {project.name}
                  </span>
                  <MapPin className="w-5 h-5 text-primary fill-primary-container" aria-hidden="true" />
                </div>
                <Link
                  href="/blocks"
                  className="absolute bottom-3 right-3 h-8 px-sm rounded-full bg-surface-container-lowest border border-outline-variant text-label-sm text-primary inline-flex items-center gap-1"
                >
                  <span>Full block map</span>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-sm p-md text-center bg-surface-container-low">
                <MapPin className="w-7 h-7 text-primary" aria-hidden="true" />
                <p className="text-body-sm text-on-surface-variant">
                  {project.block}, {project.zoneLabel}, GIFT City
                </p>
                <button
                  type="button"
                  onClick={() => setMapUnlocked(true)}
                  className="h-9 px-md rounded-lg bg-primary text-on-primary text-label-md"
                >
                  View on block map
                </button>
              </div>
            )}
          </div>

          <div className="rounded-lg bg-surface-container-lowest border border-outline-variant divide-y divide-outline-variant">
            {project.landmarks.map((lm) => (
              <div key={lm.name} className="px-md py-sm flex items-center justify-between gap-sm">
                <div className="min-w-0">
                  <p className="text-title-sm font-bold text-on-surface truncate">{lm.name}</p>
                  <p className="text-label-sm text-on-surface-variant">{lm.category}</p>
                </div>
                <span className="text-label-md text-primary tabular-nums shrink-0">
                  {lm.distance}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Brochure & Site Visit Card */}
        <section className="px-lg py-lg">
          <div className="rounded-lg border border-primary/30 bg-primary-tint/50 p-md flex flex-col gap-md">
            <div className="flex items-start gap-sm">
              <span className="w-11 h-11 rounded-lg bg-primary text-on-primary inline-flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-title-lg text-on-surface">Official brochure &amp; site tour</h2>
                <p className="text-body-sm text-on-surface-variant">
                  Download unit layouts, cost sheets, or book a guided walk-through in{' '}
                  {project.block}.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-sm">
              <button
                type="button"
                onClick={() => openLeadSheet(project.slug, { mode: 'brochure' })}
                className="min-h-[44px] rounded-lg border border-primary bg-surface-container-lowest text-primary text-label-lg"
              >
                Download PDF
              </button>
              <button
                type="button"
                onClick={() => openSiteVisitSheet(project.slug)}
                className="min-h-[44px] rounded-lg bg-primary text-on-primary text-label-lg"
              >
                Book site visit
              </button>
            </div>
          </div>
        </section>

        {/* Developer Accordion */}
        <section id="developer" className="px-lg pb-lg">
          <div className="rounded-lg border border-outline-variant bg-surface-container-lowest overflow-hidden">
            <button
              type="button"
              onClick={() => setDevExpanded((v) => !v)}
              className="w-full p-md flex items-center justify-between gap-sm text-left"
            >
              <div className="flex items-center gap-sm min-w-0">
                <span className="w-10 h-10 rounded-full bg-primary-tint text-primary text-title-sm font-bold inline-flex items-center justify-center shrink-0">
                  {project.developerMonogram}
                </span>
                <div className="min-w-0">
                  <h2 className="text-title-lg text-on-surface truncate">
                    {project.developerName}
                  </h2>
                  <p className="text-label-sm text-on-surface-variant">
                    Est. {developer?.established ?? 2000} · {developer?.projectCount ?? 2} projects
                    in GIFT City
                  </p>
                </div>
              </div>
              <ChevronDown
                className={`w-5 h-5 text-on-surface-variant shrink-0 transition-transform ${
                  devExpanded ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
            {devExpanded ? (
              <div className="px-md pb-md pt-xs border-t border-outline-variant flex flex-col gap-sm">
                <p className="text-body-sm text-on-surface-variant">
                  {developer?.tagline ?? 'Established developer delivering in GIFT City.'}
                </p>
                <Link
                  href={`/developers/${developerSlug}`}
                  className="self-start text-label-md text-primary inline-flex items-center gap-0.5 hover:underline"
                >
                  <span>View developer profile</span>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            ) : null}
          </div>
        </section>

        {/* FAQs */}
        <section id="faqs" className="px-lg pb-lg flex flex-col gap-md">
          <h2 className="text-headline-md text-on-surface">Frequently asked questions</h2>
          <div className="divide-y divide-outline-variant border-y border-outline-variant">
            {visibleFaqs.map((faq, idx) => {
              const open = openFaqIdx === idx;
              return (
                <div key={faq.q} className="py-xs">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(open ? null : idx)}
                    className="w-full min-h-[48px] flex items-center justify-between gap-sm text-left"
                  >
                    <span className="text-title-sm font-bold text-on-surface">{faq.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-on-surface-variant shrink-0 transition-transform ${
                        open ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {open ? (
                    <p className="pb-sm text-body-sm text-on-surface-variant leading-relaxed">
                      {faq.a}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
          {project.faqs.length > 3 ? (
            <button
              type="button"
              onClick={() => setShowAllFaqs((v) => !v)}
              className="self-start text-label-md text-primary underline"
            >
              {showAllFaqs ? 'Show fewer questions' : `See more (${project.faqs.length - 3})`}
            </button>
          ) : null}
        </section>

        {/* Quick Links & Nearby */}
        <section className="px-lg pb-lg flex flex-col gap-lg">
          {moreByDeveloper.length > 0 ? (
            <div className="flex flex-col gap-sm">
              <h2 className="text-title-lg text-on-surface">More by {project.developerName}</h2>
              <div className="flex gap-sm overflow-x-auto no-scrollbar">
                {moreByDeveloper.map((item) => (
                  <Link
                    key={item.slug}
                    href={`/projects/${item.slug}`}
                    className="shrink-0 w-[210px] rounded-lg border border-outline-variant bg-surface-container-lowest overflow-hidden"
                  >
                    <div className="h-28 bg-surface-container-low">
                      <SmartImage
                        src={item.heroImage}
                        alt={item.name}
                        className="w-full h-full object-cover"
                        fallbackLabel={item.monogram}
                      />
                    </div>
                    <div className="p-sm">
                      <p className="text-title-sm font-bold text-on-surface truncate">{item.name}</p>
                      <p className="text-label-sm text-on-surface-variant truncate">
                        {item.block} · {item.priceShort}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          <div className="flex flex-col gap-sm">
            <h2 className="text-title-lg text-on-surface">Nearby projects</h2>
            <div className="flex flex-col gap-sm">
              {nearbyProjects.map((item) => (
                <Link
                  key={item.slug}
                  href={`/projects/${item.slug}`}
                  className="rounded-lg border border-outline-variant bg-surface-container-lowest p-sm flex items-center gap-sm hover:border-primary"
                >
                  <div className="w-16 h-16 rounded-md overflow-hidden shrink-0 bg-surface-container-low">
                    <SmartImage
                      src={item.heroImage}
                      alt={item.name}
                      className="w-full h-full object-cover"
                      fallbackLabel={item.monogram}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-title-sm font-bold text-on-surface truncate">{item.name}</p>
                    <p className="text-label-sm text-on-surface-variant truncate">
                      {item.block}, {item.zoneLabel} · {item.configSummary}
                    </p>
                    <p className="text-label-md text-primary tabular-nums">{item.priceDisplay}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-on-surface-variant shrink-0" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>

          <p className="text-label-sm text-on-surface-variant leading-relaxed">
            Information shown is indicative and based on developer brochures and public RERA
            records as of 20 Dec 2026. Verify all details before booking.
          </p>
        </section>
      </div>

      {/* Desktop Sticky Right Advisor Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[360px] lg:shrink-0 lg:sticky lg:top-[92px] gap-4">
        <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6 flex flex-col gap-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-label-sm text-on-surface-variant">Indicative price range</p>
              <p className="text-headline-md text-on-surface tabular-nums mt-0.5">
                {project.priceOnRequest ? 'Price on request' : project.priceDisplay}
              </p>
              <p className="text-body-sm text-on-surface-variant tabular-nums mt-1">
                {formatRate(project.rateSqft, areaUnit)} base rate
              </p>
            </div>
            <div className="inline-flex rounded-full border border-outline-variant bg-surface-container-low p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setAreaUnit('sqft')}
                className={`h-7 px-2.5 rounded-full text-label-sm ${areaUnit === 'sqft' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'}`}
              >
                sq ft
              </button>
              <button
                type="button"
                onClick={() => setAreaUnit('sqm')}
                className={`h-7 px-2.5 rounded-full text-label-sm ${areaUnit === 'sqm' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'}`}
              >
                sq m
              </button>
            </div>
          </div>

          <div className="rounded-lg bg-primary-tint border border-outline-variant p-4 flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-primary text-on-primary text-title-lg flex items-center justify-center shrink-0">
              {project.advisorMonogram}
            </div>
            <div className="min-w-0">
              <p className="text-title-sm font-bold text-on-surface truncate">{project.advisorName}</p>
              <p className="text-label-sm text-on-surface-variant tabular-nums truncate">
                Project Advisor · {project.advisorPhoneMasked}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => openLeadSheet(project.slug)}
              className="w-full h-11 rounded-lg bg-primary text-on-primary text-label-lg"
            >
              Get price details
            </button>
            <button
              type="button"
              onClick={() => openLeadSheet(project.slug, { mode: 'brochure' })}
              className="w-full h-11 rounded-lg border border-primary text-primary text-label-lg"
            >
              Download brochure
            </button>
            <button
              type="button"
              onClick={() => openSiteVisitSheet(project.slug)}
              className="w-full h-11 rounded-lg border border-outline-variant text-on-surface text-label-lg inline-flex items-center justify-center gap-2 hover:border-primary"
            >
              <Calendar className="w-4 h-4 text-primary" aria-hidden="true" />
              <span>Schedule site visit</span>
            </button>
            <button
              type="button"
              onClick={() => openLeadSheet(project.slug, { mode: 'whatsapp' })}
              className="w-full h-11 rounded-lg border border-success text-success text-label-lg inline-flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>Chat on WhatsApp</span>
            </button>
          </div>

          <div className="pt-4 border-t border-outline-variant flex flex-col gap-1 text-label-sm text-on-surface-variant">
            <p className="font-bold text-on-surface">{project.emiHeadline}</p>
            <p>{project.emiSubline}</p>
          </div>
        </div>
      </aside>
      </div>

      <div className="hidden lg:block mt-8">
        <MobileFooter />
      </div>
      <BackToTopButton aboveTabBar={false} />

      {/* Mobile Sticky Bottom Conversion Bar */}
      <div className="lg:hidden fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] z-40 bg-surface-container-lowest border-t border-outline-variant px-md py-sm flex items-center gap-sm">
        <button
          type="button"
          onClick={() => openLeadSheet(project.slug, { mode: 'whatsapp' })}
          aria-label="WhatsApp advisor"
          className="w-11 h-11 rounded-lg border border-success text-success inline-flex items-center justify-center shrink-0"
        >
          <MessageCircle className="w-5 h-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => openLeadSheet(project.slug, { mode: 'brochure' })}
          className="min-h-[44px] flex-1 rounded-lg border border-primary text-primary text-label-lg"
        >
          Brochure
        </button>
        <button
          type="button"
          onClick={() => openLeadSheet(project.slug)}
          className="min-h-[44px] flex-[1.3] rounded-lg bg-primary text-on-primary text-label-lg"
        >
          Get price details
        </button>
      </div>

      {/* Floor Plan Zoom Modal */}
      <AnimatePresence>
        {zoomPlan ? (
          <motion.div
            key="zoom-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setZoomPlan(null)}
            className="fixed inset-0 z-50 bg-scrim/90 flex flex-col items-center justify-center p-lg"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[390px] lg:max-w-[760px] flex flex-col gap-md"
            >
              <div className="flex items-center justify-between text-surface-container-lowest">
                <div>
                  <p className="text-title-lg">{zoomPlan.title}</p>
                  <p className="text-label-sm opacity-80 tabular-nums">{zoomPlan.price}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setZoomPlan(null)}
                  aria-label="Close floor plan"
                  className="w-9 h-9 rounded-full bg-surface-container-lowest/20 inline-flex items-center justify-center"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
              <div className="rounded-lg overflow-hidden bg-surface-container-lowest">
                <SmartImage
                  src={zoomPlan.image}
                  alt={zoomPlan.title}
                  className="w-full h-auto object-contain"
                  fallbackLabel={zoomPlan.title}
                />
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Payment Breakup Bottom Sheet */}
      <AnimatePresence>
        {paymentSheetOpen ? (
          <motion.div
            key="payment-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPaymentSheetOpen(false)}
            className="fixed inset-0 z-50 bg-scrim/50 flex items-end lg:items-center justify-center lg:p-6"
          >
            <motion.div
              key="payment-panel"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[390px] lg:max-w-[460px] rounded-t-2xl lg:rounded-2xl bg-surface-container-lowest border-t lg:border border-outline-variant p-lg flex flex-col gap-md"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-headline-md text-on-surface">Payment milestones</h2>
                <button
                  type="button"
                  onClick={() => setPaymentSheetOpen(false)}
                  aria-label="Close payment plan"
                  className="w-9 h-9 rounded-full bg-surface-container-low inline-flex items-center justify-center"
                >
                  <X className="w-[18px] h-[18px]" aria-hidden="true" />
                </button>
              </div>
              <div className="divide-y divide-outline-variant border-y border-outline-variant">
                {PAYMENT_MILESTONES.map((m) => (
                  <div key={m.stage} className="py-sm flex items-center justify-between gap-sm">
                    <span className="text-body-sm text-on-surface">{m.stage}</span>
                    <span className="text-title-sm font-bold text-primary tabular-nums shrink-0">
                      {m.pct}
                    </span>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setPaymentSheetOpen(false);
                  openLeadSheet(project.slug);
                }}
                className="min-h-[44px] rounded-lg bg-primary text-on-primary text-label-lg"
              >
                Request detailed cost sheet
              </button>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </AppShell>
  );
}
