'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  Phone,
  MessageCircle,
  ChevronDown,
  Globe,
  Camera,
  Share2,
  Briefcase,
  Play,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';

interface MobileFooterProps {
  className?: string;
}

export function MobileFooter({ className = '' }: MobileFooterProps) {
  const { openLeadSheet, showToast } = useApp();
  const [disclaimerExpanded, setDisclaimerExpanded] = useState(false);

  const handleSocialClick = (platform: string) => {
    showToast(`GiftCityDekho on ${platform}`);
  };

  return (
    <footer
      className={`bg-surface-container-low border-t border-outline-variant text-on-surface ${className}`}
    >
      {/* Advisor strip */}
      <div className="bg-primary-tint border-b border-outline-variant">
        <div className="max-w-[1280px] mx-auto px-lg lg:px-8 py-lg flex flex-col lg:flex-row lg:items-center lg:justify-between gap-md">
          <div className="flex items-baseline justify-between lg:justify-start lg:gap-lg gap-sm">
            <h2 className="text-title-lg lg:text-headline-md text-on-surface">Talk to an advisor</h2>
            <span className="text-body-md text-on-surface-variant tabular-nums">
              +91 79 4000 1140
            </span>
          </div>
          <div className="grid grid-cols-2 lg:flex lg:items-center gap-sm lg:min-w-[300px]">
            <a
              href="tel:+917940001140"
              className="min-h-[44px] px-md lg:px-6 rounded-lg bg-primary text-on-primary text-label-lg inline-flex items-center justify-center gap-xs whitespace-nowrap"
            >
              <Phone className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>Call</span>
            </a>
            <button
              type="button"
              onClick={() => openLeadSheet('sobha-dream-heights', { mode: 'whatsapp' })}
              className="min-h-[44px] px-md lg:px-6 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface text-label-lg inline-flex items-center justify-center gap-xs whitespace-nowrap"
            >
              <MessageCircle className="w-[18px] h-[18px] text-success" aria-hidden="true" />
              <span>WhatsApp</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-lg lg:px-8 py-lg lg:py-12 flex flex-col gap-lg">
        {/* Desktop 4-column link grid */}
        <div className="hidden lg:grid lg:grid-cols-4 gap-8 pb-8 border-b border-outline-variant">
          <div className="flex flex-col gap-2">
            <h3 className="text-title-sm font-bold text-on-surface mb-1">Residential</h3>
            <Link href="/listings?category=residential&bhk=2%20BHK" className="text-body-sm text-on-surface-variant hover:text-primary">2 BHK apartments</Link>
            <Link href="/listings?category=residential&bhk=3%20BHK" className="text-body-sm text-on-surface-variant hover:text-primary">3 BHK apartments</Link>
            <Link href="/listings?category=residential&bhk=4%20BHK" className="text-body-sm text-on-surface-variant hover:text-primary">4 BHK apartments</Link>
            <Link href="/listings?category=residential&status=Ready%20to%20move" className="text-body-sm text-on-surface-variant hover:text-primary">Ready to move</Link>
            <Link href="/listings?category=residential&status=New%20launch" className="text-body-sm text-on-surface-variant hover:text-primary">New launches</Link>
            <Link href="/listings?category=residential&status=Under%20construction" className="text-body-sm text-on-surface-variant hover:text-primary">Under construction</Link>
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="text-title-sm font-bold text-on-surface mb-1">Commercial</h3>
            <Link href="/listings?category=commercial&txn=buy" className="text-body-sm text-on-surface-variant hover:text-primary">Office spaces for sale</Link>
            <Link href="/listings?category=commercial&txn=lease" className="text-body-sm text-on-surface-variant hover:text-primary">Office spaces for lease</Link>
            <Link href="/listings?category=commercial&zone=SEZ" className="text-body-sm text-on-surface-variant hover:text-primary">SEZ offices</Link>
            <Link href="/listings?category=commercial&zone=DTA" className="text-body-sm text-on-surface-variant hover:text-primary">DTA offices</Link>
            <Link href="/listings?category=commercial" className="text-body-sm text-on-surface-variant hover:text-primary">Business towers</Link>
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="text-title-sm font-bold text-on-surface mb-1">Blocks</h3>
            <Link href="/blocks?mode=residential&block=Block%2041" className="text-body-sm text-on-surface-variant hover:text-primary">Block 41 · Zone 4</Link>
            <Link href="/blocks?mode=commercial&block=Block%2014" className="text-body-sm text-on-surface-variant hover:text-primary">Block 14 · Zone 1</Link>
            <Link href="/blocks?mode=residential&block=Block%2053" className="text-body-sm text-on-surface-variant hover:text-primary">Block 53 · Zone 5</Link>
            <Link href="/blocks?mode=residential&block=Block%2038" className="text-body-sm text-on-surface-variant hover:text-primary">Block 38 · Zone 3</Link>
            <Link href="/blocks" className="text-body-sm text-primary font-medium hover:underline">View all blocks</Link>
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="text-title-sm font-bold text-on-surface mb-1">Developers</h3>
            <Link href="/developers/sobha-limited" className="text-body-sm text-on-surface-variant hover:text-primary">Sobha Limited</Link>
            <Link href="/developers/savvy-infrastructures" className="text-body-sm text-on-surface-variant hover:text-primary">Savvy Infrastructures</Link>
            <Link href="/developers/shilp-group" className="text-body-sm text-on-surface-variant hover:text-primary">Shilp Group</Link>
            <Link href="/developers/brigade-group" className="text-body-sm text-on-surface-variant hover:text-primary">Brigade Group</Link>
            <Link href="/developers/bakeri-group" className="text-body-sm text-on-surface-variant hover:text-primary">Bakeri Group</Link>
            <Link href="/developers" className="text-body-sm text-primary font-medium hover:underline">View all developers</Link>
          </div>
        </div>

        {/* Mobile collapsible link groups */}
        <div className="lg:hidden divide-y divide-outline-variant border-y border-outline-variant">
          <details open className="py-xs group">
            <summary className="min-h-[44px] flex items-center justify-between cursor-pointer list-none text-title-lg text-on-surface">
              <span>Residential</span>
              <ChevronDown
                className="w-5 h-5 text-on-surface-variant transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="pb-sm flex flex-col">
              <Link
                href="/listings?category=residential&bhk=2%20BHK"
                className="min-h-[44px] flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                2 BHK apartments
              </Link>
              <Link
                href="/listings?category=residential&bhk=3%20BHK"
                className="min-h-[44px] flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                3 BHK apartments
              </Link>
              <Link
                href="/listings?category=residential&bhk=4%20BHK"
                className="min-h-[44px] flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                4 BHK apartments
              </Link>
              <Link
                href="/listings?category=residential&status=Ready%20to%20move"
                className="min-h-[44px] flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                Ready to move
              </Link>
              <Link
                href="/listings?category=residential&status=New%20launch"
                className="min-h-[44px] flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                New launches
              </Link>
              <Link
                href="/listings?category=residential&status=Under%20construction"
                className="min-h-[44px] flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                Under construction
              </Link>
            </div>
          </details>

          <details className="py-xs group">
            <summary className="min-h-[44px] flex items-center justify-between cursor-pointer list-none text-title-lg text-on-surface">
              <span>Commercial</span>
              <ChevronDown
                className="w-5 h-5 text-on-surface-variant transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="pb-sm flex flex-col">
              <Link
                href="/listings?category=commercial&txn=buy"
                className="min-h-[44px] flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                Office spaces for sale
              </Link>
              <Link
                href="/listings?category=commercial&txn=lease"
                className="min-h-[44px] flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                Office spaces for lease
              </Link>
              <Link
                href="/listings?category=commercial&zone=SEZ"
                className="min-h-[44px] flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                SEZ offices
              </Link>
              <Link
                href="/listings?category=commercial&zone=DTA"
                className="min-h-[44px] flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                DTA offices
              </Link>
              <Link
                href="/listings?category=commercial"
                className="min-h-[44px] flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                Business towers
              </Link>
            </div>
          </details>

          <details className="py-xs group">
            <summary className="min-h-[44px] flex items-center justify-between cursor-pointer list-none text-title-lg text-on-surface">
              <span>Blocks</span>
              <ChevronDown
                className="w-5 h-5 text-on-surface-variant transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="pb-sm flex flex-col">
              <Link
                href="/blocks?mode=residential&block=Block%2041"
                className="min-h-[44px] flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                Block 41 · Zone 4
              </Link>
              <Link
                href="/blocks?mode=commercial&block=Block%2014"
                className="min-h-[44px] flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                Block 14 · Zone 1
              </Link>
              <Link
                href="/blocks?mode=residential&block=Block%2053"
                className="min-h-[44px] flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                Block 53 · Zone 5
              </Link>
              <Link
                href="/blocks?mode=residential&block=Block%2038"
                className="min-h-[44px] flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                Block 38 · Zone 3
              </Link>
              <Link
                href="/blocks"
                className="min-h-[44px] flex items-center text-body-sm text-primary"
              >
                View all blocks
              </Link>
            </div>
          </details>

          <details className="py-xs group">
            <summary className="min-h-[44px] flex items-center justify-between cursor-pointer list-none text-title-lg text-on-surface">
              <span>Developers</span>
              <ChevronDown
                className="w-5 h-5 text-on-surface-variant transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="pb-sm flex flex-col">
              <Link
                href="/developers/sobha-limited"
                className="min-h-[44px] flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                Sobha Limited
              </Link>
              <Link
                href="/developers/savvy-infrastructures"
                className="min-h-[44px] flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                Savvy Infrastructures
              </Link>
              <Link
                href="/developers/shilp-group"
                className="min-h-[44px] flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                Shilp Group
              </Link>
              <Link
                href="/developers/brigade-group"
                className="min-h-[44px] flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                Brigade Group
              </Link>
              <Link
                href="/developers/bakeri-group"
                className="min-h-[44px] flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                Bakeri Group
              </Link>
              <Link
                href="/developers/nila-infrastructures"
                className="min-h-[44px] flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                Nila Infrastructures
              </Link>
              <Link
                href="/developers"
                className="min-h-[44px] flex items-center text-body-sm text-primary"
              >
                View all developers
              </Link>
            </div>
          </details>
        </div>

        {/* Company, Explore & Follow */}
        <div className="pt-md border-t border-outline-variant flex flex-col gap-md">
          <div className="flex flex-col gap-xs">
            <h2 className="text-title-lg text-on-surface">Company</h2>
            <div className="flex flex-wrap gap-x-md">
              <button
                type="button"
                onClick={() => openLeadSheet('sobha-dream-heights')}
                className="min-h-[44px] inline-flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                Contact
              </button>
              <Link
                href="/projects/sobha-dream-heights#legal-docs"
                className="min-h-[44px] inline-flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                Terms
              </Link>
              <Link
                href="/projects/sobha-dream-heights#legal-docs"
                className="min-h-[44px] inline-flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                Privacy
              </Link>
              <Link
                href="/projects/sobha-dream-heights#legal-docs"
                className="min-h-[44px] inline-flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                RERA information
              </Link>
            </div>
          </div>

          <div className="flex flex-col gap-xs">
            <h2 className="text-title-lg text-on-surface">Explore</h2>
            <div className="flex flex-wrap gap-x-md">
              <Link
                href="/listings"
                className="min-h-[44px] inline-flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                All projects
              </Link>
              <Link
                href="/blocks"
                className="min-h-[44px] inline-flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                Block map
              </Link>
              <Link
                href="/developers"
                className="min-h-[44px] inline-flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                Developers
              </Link>
              <Link
                href="/saved"
                className="min-h-[44px] inline-flex items-center text-body-sm text-on-surface-variant hover:text-primary"
              >
                Saved
              </Link>
            </div>
          </div>

          <div className="flex flex-col gap-sm">
            <h2 className="text-title-lg text-on-surface">Follow</h2>
            <div className="flex items-center gap-sm">
              {[
                { label: 'Website', Icon: Globe },
                { label: 'Instagram', Icon: Camera },
                { label: 'Share', Icon: Share2 },
                { label: 'LinkedIn', Icon: Briefcase },
                { label: 'YouTube', Icon: Play },
              ].map(({ label, Icon }) => (
                <button
                  key={label}
                  type="button"
                  aria-label={label}
                  onClick={() => handleSocialClick(label)}
                  className="w-11 h-11 rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:text-primary hover:border-primary inline-flex items-center justify-center"
                >
                  <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Disclaimer & updated */}
        <div className="flex flex-col gap-xs pt-md border-t border-outline-variant">
          <p className="text-label-sm text-on-surface-variant leading-relaxed">
            Information is indicative and prices and availability change.{' '}
            {disclaimerExpanded ? (
              <span>
                Verify RERA details on the official RERA website before making a decision. This is
                not an offer or solicitation.
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setDisclaimerExpanded(true)}
                className="text-primary underline ml-xs"
              >
                Read more
              </button>
            )}
          </p>
          <p className="text-label-sm text-on-surface-variant">Data last updated 20 Dec 2026</p>
        </div>

        {/* Support & Copyright */}
        <div className="flex flex-col gap-xs">
          <a
            href="mailto:support@giftcitydekho.in"
            className="text-label-sm text-on-surface-variant hover:text-primary"
          >
            support@giftcitydekho.in
          </a>
          <p className="text-label-sm text-on-surface-variant">
            © 2026 GiftCityDekho. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
