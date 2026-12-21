import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { PROJECTS } from '@/lib/data';
import { AppShell } from '@/components/AppShell';
import { DesktopHeader } from '@/components/DesktopHeader';
import { SiteVisitFormContent } from '@/components/SiteVisitModal';

export default function SiteVisitPage() {
  const project = PROJECTS[0];

  return (
    <AppShell className="flex flex-col pb-12">
      <DesktopHeader />
      <header className="lg:hidden sticky top-0 z-30 bg-surface-container-lowest border-b border-outline-variant px-md h-14 flex items-center gap-xs">
        <Link
          href="/menu"
          aria-label="Back to menu"
          className="w-10 h-10 rounded-full inline-flex items-center justify-center text-on-surface hover:bg-surface-container-low shrink-0"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </Link>
        <h1 className="text-title-lg text-on-surface">{project.name}</h1>
      </header>
      <div className="p-lg lg:max-w-[560px] lg:mx-auto lg:w-full lg:my-10 lg:rounded-2xl lg:border lg:border-outline-variant lg:bg-surface-container-lowest lg:p-8">
        <div className="hidden lg:flex items-center gap-xs pb-4 mb-4 border-b border-outline-variant">
          <Link
            href="/menu"
            aria-label="Back to menu"
            className="w-9 h-9 rounded-full inline-flex items-center justify-center text-on-surface hover:bg-surface-container-low shrink-0"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </Link>
          <h1 className="text-headline-md text-on-surface">{project.name}</h1>
        </div>
        <SiteVisitFormContent project={project} embedded />
      </div>
    </AppShell>
  );
}
