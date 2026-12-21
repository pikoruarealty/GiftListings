'use client';

import React from 'react';
import Link from 'next/link';
import {
  Building2,
  Briefcase,
  Users,
  Bookmark,
  Phone,
  MessageCircle,
  ShieldCheck,
  Calendar,
  FileText,
  ChevronRight,
  MapPin,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { AppShell } from '@/components/AppShell';
import { BottomTabBar } from '@/components/BottomTabBar';
import { DesktopHeader } from '@/components/DesktopHeader';
import { MobileFooter } from '@/components/MobileFooter';

export function MenuClient() {
  const { openLeadSheet } = useApp();

  return (
    <AppShell className="flex flex-col pb-24 lg:pb-0">
      <DesktopHeader />
      <header className="lg:hidden sticky top-0 z-30 bg-surface-container-lowest border-b border-outline-variant px-lg h-14 flex items-center justify-between">
        <h1 className="text-headline-md text-on-surface">Menu</h1>
        <span className="text-label-sm text-on-surface-variant">GIFT City</span>
      </header>

      <div className="px-lg lg:px-8 py-lg lg:py-10 flex flex-col gap-lg lg:max-w-[780px] lg:mx-auto lg:w-full">
        <div className="hidden lg:flex items-baseline justify-between border-b border-outline-variant pb-4">
          <h1 className="text-[28px] font-bold text-on-surface">Menu</h1>
          <span className="text-body-sm text-on-surface-variant">GIFT City directory &amp; tools</span>
        </div>
        {/* Explore */}
        <section className="flex flex-col gap-xs">
          <h2 className="text-label-md text-on-surface-variant uppercase tracking-wide px-xs">
            Explore
          </h2>
          <div className="rounded-lg border border-outline-variant bg-surface-container-lowest divide-y divide-outline-variant overflow-hidden">
            {[
              { href: '/listings?category=residential', label: 'Residential', desc: '2, 3 & 4 BHK apartments and penthouses', Icon: Building2 },
              { href: '/listings?category=commercial', label: 'Commercial', desc: 'SEZ & DTA office suites and towers', Icon: Briefcase },
              { href: '/blocks', label: 'Block map', desc: 'Browse rates by GIFT City block', Icon: MapPin },
              { href: '/developers', label: 'Developers', desc: 'Verified builders & project portfolios', Icon: Users },
            ].map(({ href, label, desc, Icon }) => (
              <Link
                key={href}
                href={href}
                className="min-h-[60px] px-md py-sm flex items-center gap-md hover:bg-surface-container-low"
              >
                <span className="w-10 h-10 rounded-full bg-primary-tint text-primary inline-flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-title-sm font-bold text-on-surface">{label}</p>
                  <p className="text-label-sm text-on-surface-variant truncate">{desc}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-on-surface-variant shrink-0" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>

        {/* Your activity */}
        <section className="flex flex-col gap-xs">
          <h2 className="text-label-md text-on-surface-variant uppercase tracking-wide px-xs">
            Personal
          </h2>
          <div className="rounded-lg border border-outline-variant bg-surface-container-lowest divide-y divide-outline-variant overflow-hidden">
            <Link
              href="/my-space"
              className="min-h-[60px] px-md py-sm flex items-center gap-md hover:bg-surface-container-low"
            >
              <span className="w-10 h-10 rounded-full bg-primary-tint text-primary inline-flex items-center justify-center shrink-0">
                <Bookmark className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-title-sm font-bold text-on-surface">My space</p>
                <p className="text-label-sm text-on-surface-variant">
                  Recently viewed, enquiries &amp; unit preferences
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-on-surface-variant shrink-0" aria-hidden="true" />
            </Link>
            <Link
              href="/lead-sheet"
              className="min-h-[56px] px-md py-sm flex items-center gap-md hover:bg-surface-container-low"
            >
              <span className="w-10 h-10 rounded-full bg-surface-container-low text-on-surface inline-flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" aria-hidden="true" />
              </span>
              <span className="flex-1 text-title-sm font-bold text-on-surface">
                Request price sheet
              </span>
              <ChevronRight className="w-4 h-4 text-on-surface-variant shrink-0" aria-hidden="true" />
            </Link>
            <Link
              href="/site-visit"
              className="min-h-[56px] px-md py-sm flex items-center gap-md hover:bg-surface-container-low"
            >
              <span className="w-10 h-10 rounded-full bg-surface-container-low text-on-surface inline-flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5" aria-hidden="true" />
              </span>
              <span className="flex-1 text-title-sm font-bold text-on-surface">
                Book a site visit
              </span>
              <ChevronRight className="w-4 h-4 text-on-surface-variant shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Advisor Desk */}
        <section className="flex flex-col gap-xs">
          <h2 className="text-label-md text-on-surface-variant uppercase tracking-wide px-xs">
            Advisor Desk
          </h2>
          <div className="rounded-lg border border-outline-variant bg-surface-container-lowest divide-y divide-outline-variant overflow-hidden">
            <a
              href="tel:+917940001140"
              className="min-h-[56px] px-md py-sm flex items-center gap-md hover:bg-surface-container-low"
            >
              <span className="w-10 h-10 rounded-full bg-primary text-on-primary inline-flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-title-sm font-bold text-on-surface">Call advisor</p>
                <p className="text-label-sm text-on-surface-variant tabular-nums">
                  +91 79 4000 1140
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-on-surface-variant shrink-0" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => openLeadSheet('sobha-dream-heights', { mode: 'whatsapp' })}
              className="w-full min-h-[56px] px-md py-sm flex items-center gap-md hover:bg-surface-container-low text-left"
            >
              <span className="w-10 h-10 rounded-full bg-success-container text-success inline-flex items-center justify-center shrink-0">
                <MessageCircle className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-title-sm font-bold text-on-surface">WhatsApp advisor</p>
                <p className="text-label-sm text-on-surface-variant">Instant brochure &amp; pricing</p>
              </div>
              <ChevronRight className="w-4 h-4 text-on-surface-variant shrink-0" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* Legal */}
        <section className="flex flex-col gap-xs">
          <h2 className="text-label-md text-on-surface-variant uppercase tracking-wide px-xs">
            Legal
          </h2>
          <Link
            href="/projects/sobha-dream-heights#legal-docs"
            className="rounded-lg border border-outline-variant bg-surface-container-lowest min-h-[56px] px-md py-sm flex items-center gap-md hover:border-primary"
          >
            <span className="w-10 h-10 rounded-full bg-surface-container-low text-on-surface inline-flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-title-sm font-bold text-on-surface">Legal &amp; RERA info</p>
              <p className="text-label-sm text-on-surface-variant">Terms, privacy &amp; disclaimers</p>
            </div>
            <ChevronRight className="w-4 h-4 text-on-surface-variant shrink-0" aria-hidden="true" />
          </Link>
        </section>

        <p className="text-label-sm text-on-surface-variant text-center pt-xs">
          GIFT Listings · Data updated 20 Dec 2026
        </p>
      </div>

      <div className="hidden lg:block mt-auto">
        <MobileFooter />
      </div>

      <BottomTabBar />
    </AppShell>
  );
}
