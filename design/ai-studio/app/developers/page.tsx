import Link from 'next/link';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { DEVELOPERS, getProjectsByDeveloper } from '@/lib/data';
import { AppShell } from '@/components/AppShell';
import { DesktopHeader } from '@/components/DesktopHeader';
import { MobileFooter } from '@/components/MobileFooter';

export default function DevelopersDirectoryPage() {
  return (
    <AppShell className="flex flex-col">
      <DesktopHeader />

      <header className="lg:hidden sticky top-0 z-30 bg-surface-container-lowest border-b border-outline-variant px-md h-14 flex items-center gap-xs">
        <Link
          href="/"
          aria-label="Back to home"
          className="w-10 h-10 rounded-full inline-flex items-center justify-center text-on-surface hover:bg-surface-container-low shrink-0"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </Link>
        <h1 className="text-headline-md text-on-surface">Developers</h1>
      </header>

      <div className="lg:max-w-[1280px] lg:mx-auto lg:w-full px-lg lg:px-8 py-lg lg:py-10 flex flex-col gap-md">
        <div>
          <h1 className="hidden lg:block text-[28px] leading-[34px] font-bold text-on-surface mb-1">
            Developers
          </h1>
          <p className="text-body-sm text-on-surface-variant">
            Verified residential and commercial developers active in GIFT City, Gandhinagar.
          </p>
        </div>

        <div className="flex flex-col lg:grid lg:grid-cols-2 gap-sm lg:gap-4">
          {DEVELOPERS.map((dev) => {
            const count = getProjectsByDeveloper(dev.id).length;
            return (
              <Link
                key={dev.id}
                href={`/developers/${dev.slug}`}
                className="rounded-lg border border-outline-variant bg-surface-container-lowest p-md lg:p-5 flex items-center gap-md hover:border-primary"
              >
                <span className="w-12 h-12 rounded-lg bg-primary-tint border border-outline-variant text-primary text-title-lg font-bold inline-flex items-center justify-center shrink-0">
                  {dev.monogram}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-title-lg text-on-surface truncate">{dev.name}</p>
                  <p className="text-body-sm text-on-surface-variant truncate">{dev.tagline}</p>
                  <p className="text-label-sm text-primary tabular-nums mt-0.5">
                    Est. {dev.established} · {count} live {count === 1 ? 'listing' : 'listings'}
                  </p>
                </div>
                <ChevronRight className="w-5 h-5 text-on-surface-variant shrink-0" aria-hidden="true" />
              </Link>
            );
          })}
        </div>
      </div>

      <MobileFooter />
    </AppShell>
  );
}
