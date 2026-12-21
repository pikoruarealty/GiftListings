'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  X,
  ChevronLeft,
  ChevronRight,
  FileText,
  Download,
  MessageCircle,
  Heart,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { IMAGES, type Project } from '@/lib/data';
import { useApp } from '@/components/AppProvider';
import { AppShell } from '@/components/AppShell';
import { DesktopHeader } from '@/components/DesktopHeader';
import { MobileFooter } from '@/components/MobileFooter';
import { SmartImage } from '@/components/SmartImage';

interface GalleryClientProps {
  project: Project;
}

interface GalleryItem {
  src: string;
  label: string;
  category: string;
}

const CATEGORIES = ['Elevation', 'Interiors', 'Amenities', 'Site plan', 'Brochure', 'Location'];

export function GalleryClient({ project }: GalleryClientProps) {
  const { isSaved, toggleSaved, openLeadSheet } = useApp();
  const saved = isSaved(project.slug);
  const [activeCat, setActiveCat] = useState<string>('Elevation');
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  const items = useMemo<GalleryItem[]>(() => {
    const base = project.gallery.length > 0 ? project.gallery : [project.heroImage];
    return [
      { src: base[0] ?? project.heroImage, label: `${project.name} front facade`, category: 'Elevation' },
      { src: base[1] ?? project.heroImage, label: 'Tower perspective', category: 'Elevation' },
      { src: IMAGES.resInterior1, label: 'Living & dining interior', category: 'Interiors' },
      { src: base[2] ?? IMAGES.resInterior1, label: 'Master suite layout', category: 'Interiors' },
      { src: IMAGES.resAmenity1, label: 'Pool & podium deck', category: 'Amenities' },
      { src: IMAGES.sitePlan1, label: 'Master site layout', category: 'Site plan' },
      { src: IMAGES.resPlan1, label: 'Typical floor plate', category: 'Site plan' },
      { src: base[0] ?? project.heroImage, label: `${project.block}, ${project.zoneLabel} approach`, category: 'Location' },
    ];
  }, [project]);

  const sections = useMemo(
    () =>
      CATEGORIES.filter((c) => c !== 'Brochure').map((cat) => ({
        category: cat,
        photos: items
          .map((item, globalIdx) => ({ ...item, globalIdx }))
          .filter((item) => item.category === cat),
      })),
    [items]
  );

  // Keyboard navigation in viewer
  useEffect(() => {
    if (viewerIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setViewerIndex(null);
      if (e.key === 'ArrowRight') setViewerIndex((i) => (i === null ? null : (i + 1) % items.length));
      if (e.key === 'ArrowLeft')
        setViewerIndex((i) => (i === null ? null : (i - 1 + items.length) % items.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewerIndex, items.length]);

  const scrollToCat = (cat: string) => {
    setActiveCat(cat);
    const el = document.getElementById(`gal-${cat.replace(/\s+/g, '-').toLowerCase()}`);
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 116;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  return (
    <AppShell className="flex flex-col pb-24 lg:pb-0">
      <DesktopHeader />
      <header className="sticky top-0 lg:top-[68px] z-30 bg-surface-container-lowest border-b border-outline-variant">
        <div className="lg:max-w-[1280px] lg:mx-auto">
          <div className="h-14 lg:h-16 px-md lg:px-8 flex items-center gap-xs lg:gap-md">
            <Link
              href={`/projects/${project.slug}`}
              aria-label="Back to project"
              className="w-10 h-10 rounded-full inline-flex items-center justify-center text-on-surface hover:bg-surface-container-low shrink-0"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </Link>
            <div className="min-w-0 flex-1">
              <h1 className="text-title-lg lg:text-headline-md text-on-surface truncate">
                {project.name}
              </h1>
              <p className="text-label-sm text-on-surface-variant tabular-nums">
                {items.length} photos &amp; plans
              </p>
            </div>
            <div className="hidden lg:flex items-center gap-sm mr-2">
              <button
                type="button"
                onClick={() => openLeadSheet(project.slug, { mode: 'brochure' })}
                className="h-10 px-4 rounded-lg border border-primary text-primary text-label-md hover:bg-primary-tint"
              >
                Brochure
              </button>
              <button
                type="button"
                onClick={() => openLeadSheet(project.slug)}
                className="h-10 px-5 rounded-lg bg-primary text-on-primary text-label-md hover:opacity-95"
              >
                Get price details
              </button>
            </div>
            <button
              type="button"
              onClick={() => toggleSaved(project.slug, project.name)}
              aria-label={saved ? 'Unsave' : 'Save'}
              className="w-10 h-10 rounded-full inline-flex items-center justify-center text-on-surface hover:bg-surface-container-low"
            >
              <Heart
                className="w-5 h-5"
                fill={saved ? '#0E5E6F' : 'none'}
                stroke={saved ? '#0E5E6F' : 'currentColor'}
                aria-hidden="true"
              />
            </button>
          </div>

          {/* Category Jump Chips */}
          <div className="px-lg lg:px-8 pb-sm flex items-center gap-xs overflow-x-auto no-scrollbar">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => scrollToCat(cat)}
                className={`shrink-0 h-8 px-md rounded-full border text-label-md ${
                  activeCat === cat
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant hover:border-primary'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="px-lg lg:px-8 py-lg lg:py-10 flex flex-col gap-xl lg:max-w-[1280px] lg:mx-auto lg:w-full">
        {sections.map((sec) => (
          <section
            key={sec.category}
            id={`gal-${sec.category.replace(/\s+/g, '-').toLowerCase()}`}
            className="flex flex-col gap-sm"
          >
            <h2 className="text-title-lg lg:text-headline-md text-on-surface">{sec.category}</h2>
            <div
              className={
                sec.photos.length === 1
                  ? 'grid grid-cols-1 lg:grid-cols-2 gap-sm lg:gap-4'
                  : 'grid grid-cols-2 lg:grid-cols-3 gap-sm lg:gap-4'
              }
            >
              {sec.photos.map((photo, idx) => (
                <button
                  key={`${photo.category}-${idx}`}
                  type="button"
                  onClick={() => setViewerIndex(photo.globalIdx)}
                  className={`rounded-lg overflow-hidden border border-outline-variant bg-surface-container-low text-left hover:border-primary transition-colors ${
                    idx === 0 && sec.photos.length > 1
                      ? 'col-span-2 lg:col-span-2 h-[220px] lg:h-[320px]'
                      : 'h-[150px] lg:h-[320px]'
                  }`}
                >
                  <SmartImage
                    src={photo.src}
                    alt={photo.label}
                    className="w-full h-full object-cover"
                    fallbackLabel={photo.label}
                  />
                </button>
              ))}
            </div>
          </section>
        ))}

        {/* Brochure PDF Card */}
        <section id="gal-brochure" className="flex flex-col gap-sm">
          <h2 className="text-title-lg lg:text-headline-md text-on-surface">Brochure</h2>
          <div className="rounded-lg border border-outline-variant bg-primary-tint p-md lg:p-6 flex items-center justify-between gap-md">
            <div className="flex items-center gap-sm min-w-0">
              <span className="w-11 h-11 rounded-lg bg-primary text-on-primary inline-flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-title-sm lg:text-title-md font-bold text-on-surface truncate">
                  {project.name} Brochure
                </p>
                <p className="text-label-sm text-on-surface-variant">PDF summary &amp; floor plans</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openLeadSheet(project.slug, { mode: 'brochure' })}
              className="h-10 px-md lg:px-5 rounded-lg bg-primary text-on-primary text-label-md inline-flex items-center gap-1 shrink-0"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Get PDF</span>
            </button>
          </div>
        </section>
      </div>

      <div className="hidden lg:block mt-auto">
        <MobileFooter />
      </div>

      {/* Sticky Bottom Bar (mobile only) */}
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

      {/* Fullscreen Viewer Modal */}
      <AnimatePresence>
        {viewerIndex !== null ? (
          <motion.div
            key="viewer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-scrim flex flex-col justify-between p-lg"
          >
            <div className="flex items-center justify-between text-surface-container-lowest">
              <div className="min-w-0">
                <p className="text-title-sm font-bold truncate">{items[viewerIndex].category}</p>
                <p className="text-label-sm opacity-80 tabular-nums">
                  {viewerIndex + 1} / {items.length} · {items[viewerIndex].label}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewerIndex(null)}
                aria-label="Close photo viewer"
                className="w-10 h-10 rounded-full bg-surface-container-lowest/20 inline-flex items-center justify-center shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="relative flex-1 flex items-center justify-center my-md overflow-hidden">
              <SmartImage
                src={items[viewerIndex].src}
                alt={items[viewerIndex].label}
                className="max-w-full max-h-[65vh] object-contain rounded-md"
                fallbackLabel={items[viewerIndex].label}
              />
            </div>

            <div className="flex items-center justify-center gap-lg">
              <button
                type="button"
                onClick={() => setViewerIndex((viewerIndex - 1 + items.length) % items.length)}
                aria-label="Previous photo"
                className="w-12 h-12 rounded-full bg-surface-container-lowest/20 text-surface-container-lowest inline-flex items-center justify-center"
              >
                <ChevronLeft className="w-6 h-6" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setViewerIndex((viewerIndex + 1) % items.length)}
                aria-label="Next photo"
                className="w-12 h-12 rounded-full bg-surface-container-lowest/20 text-surface-container-lowest inline-flex items-center justify-center"
              >
                <ChevronRight className="w-6 h-6" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </AppShell>
  );
}
