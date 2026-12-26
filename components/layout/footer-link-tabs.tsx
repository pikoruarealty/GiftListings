'use client';

import { Link } from '@/i18n/navigation';
import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { FooterLink } from './footer-links';
import { useT } from '@/i18n/t';

export interface FooterTab {
  label: string;
  heading: string;
  links: FooterLink[];
}

const SHOWN = 5;
const LINK =
  'inline-flex min-h-[28px] items-center text-body-sm text-on-surface-variant hover:text-primary';

/** "For buyers / For tenants / Commercial" search links (desktop). All panels stay in the page. */
export function FooterLinkTabs({ tabs }: { tabs: FooterTab[] }) {
  const t = useT();
  const [active, setActive] = useState(0);
  const [showAll, setShowAll] = useState(false);

  return (
    <div>
      <div className="flex gap-lg">
        {tabs.map((tab, i) => (
          <button
            key={tab.label}
            type="button"
            aria-pressed={i === active}
            onClick={() => {
              setActive(i);
              setShowAll(false);
            }}
            className={cn(
              'min-h-[44px] border-b-2 text-label-lg',
              i === active
                ? 'border-primary text-on-surface'
                : 'border-transparent text-on-surface-variant hover:text-primary',
            )}
          >
            {t(tab.label)}
          </button>
        ))}
      </div>
      {tabs.map((tab, i) => (
        <div
          key={tab.label}
          hidden={i !== active}
          className="border-t border-outline-variant pt-md"
        >
          <p className="text-title-lg text-on-surface">{t(tab.heading)}</p>
          <ul className="mt-xs grid grid-cols-3 gap-x-xl">
            {tab.links.map((link, n) => (
              <li key={link.label} hidden={!showAll && n >= SHOWN}>
                <Link href={link.href} className={LINK}>
                  {t(link.label)}
                </Link>
              </li>
            ))}
            {tab.links.length > SHOWN && !showAll ? (
              <li>
                <button
                  type="button"
                  onClick={() => setShowAll(true)}
                  className="inline-flex min-h-[28px] items-center gap-xs text-body-sm text-primary underline"
                >
                  {t('Show all links')}
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </button>
              </li>
            ) : null}
          </ul>
        </div>
      ))}
    </div>
  );
}
